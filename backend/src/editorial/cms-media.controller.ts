import {Body,Controller,Delete,Get,NotFoundException,Param,Patch,Post,Req,Res} from "@nestjs/common";
import {randomBytes} from "node:crypto";
import type {ServerResponse} from "node:http";
import {z} from "zod";
import type {AuthRequest} from "../auth/http-security.js";
import {Prisma} from "../generated/prisma/client.js";
import {PrismaService} from "../prisma.service.js";
import {PermissionService} from "../permissions/permission.service.js";
import {RequirePermission} from "../permissions/permission.guard.js";
import {MediaService} from "../media/media.service.js";
import {readUpload} from "../media/multipart.js";
import {processImage} from "../media/process.js";
import {mediaLimits,uploadLimit} from "../media/policy.js";
import {cmsRef} from "../releases/format.js";
import {ReleaseError} from "../releases/errors.js";
import {parse,revision} from "./contracts.js";
import {metadata,cmsRights,checkCapacity} from "./cms-images.js";
import {canPublish} from "./content.js";

type Tx=Prisma.TransactionClient;
const edit=metadata.extend({revision});
const remove=z.strictObject({revision});
function ref(id:string){
  if(!cmsRef.test(id))throw new NotFoundException();
  return id;
}

@Controller("admin/media")
@RequirePermission("content.manage")
export class CmsMediaController {
  constructor(private readonly db:PrismaService,private readonly permissions:PermissionService,private readonly media:MediaService){}

  private async library(tx:Tx){
    const images=await tx.cmsAsset.findMany({
      orderBy:[{rightsAcceptedAt:"desc"},{id:"desc"}],
      select:{id:true,publicId:true,altText:true,caption:true,credit:true,width:true,height:true,thumbWidth:true,thumbHeight:true,
        sizeBytes:true,revision:true,rightsAcceptedAt:true,_count:{select:{placements:true}}},
    });
    const current=await tx.$queryRaw<{assetId:string;key:string}[]>`
      SELECT p."assetId",p.key FROM "CmsPlacement" p JOIN "EditorialDocument" d USING(key,revision)`;
    return {items:images.map(i=>{
      const {id,width,height,thumbWidth,thumbHeight,_count,rightsAcceptedAt,...item}=i;
      const url="/api/admin/media/"+i.publicId+"/";
      const keys=current.filter(p=>p.assetId===id).map(p=>p.key);
      return {...item,createdAt:rightsAcceptedAt,used:_count.placements>0,
        live:keys.filter(k=>!k.startsWith("draft-")&&canPublish(k)),
        drafts:keys.filter(k=>k.startsWith("draft-")).map(k=>k.slice(6)),
        variants:{hero:{width,height,url:url+"hero"},thumb:{width:thumbWidth,height:thumbHeight,url:url+"thumb"}}};
    }),limits:{...mediaLimits,fileBytes:uploadLimit()},rights:cmsRights,
      usage:{assets:images.length,storageBytes:images.reduce((n,i)=>n+i.sizeBytes,0)}};
  }
  private mutate(r:AuthRequest,run:(tx:Tx)=>Promise<void>){
    return this.db.$transaction(async tx=>{
      await this.permissions.lockActor(tx,r.subject);
      await this.permissions.require(r.subject,"content.manage",tx);
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(58201320)::text`;
      await run(tx);
      return this.library(tx);
    });
  }
  @Get() list(){return this.library(this.db);}

  @Post() async upload(@Req() r:AuthRequest){
    this.media.budget(r.subject,true);
    const {bytes,fields}=await readUpload(r,"cms");
    const copy=parse(metadata,{altText:fields.altText,caption:fields.caption,credit:fields.credit});
    const {hero,thumb}=await processImage(bytes).then(result=>result.variants).catch(()=>{
      throw new ReleaseError(400,{code:"invalid_image",message:"Use a valid static JPEG, PNG or WebP of at least 600 × 315 pixels."});
    });
    const sizeBytes=hero.bytes.length+thumb.bytes.length,actor=r.subject.userId;
    return this.mutate(r,async tx=>{
      const count=await tx.auditEvent.count({where:{actor,action:"cms_image_uploaded",createdAt:{gt:new Date(Date.now()-3600000)}}});
      if(count>=mediaLimits.uploadsPerHour)throw new ReleaseError(429,{code:"upload_limit",message:"Upload limit reached. Try again later."});
      const usage=await tx.cmsAsset.aggregate({_count:true,_sum:{sizeBytes:true}});
      checkCapacity(usage._count,usage._sum.sizeBytes??0,sizeBytes);
      const image=await tx.cmsAsset.create({data:{...copy,publicId:"cms_"+randomBytes(24).toString("base64url"),
        width:hero.width,height:hero.height,thumbWidth:thumb.width,thumbHeight:thumb.height,
        hero:new Uint8Array(hero.bytes),thumb:new Uint8Array(thumb.bytes),sizeBytes,uploadedBy:actor,
        rightsVersion:cmsRights.version,rightsDeclaration:cmsRights.wording},select:{id:true}});
      await tx.auditEvent.create({data:{actor,object:image.id,action:"cms_image_uploaded",newValues:{revision:1,sizeBytes}}});
    });
  }
  @Patch(":ref") update(@Req()r:AuthRequest,@Param("ref")id:string,@Body()body:unknown){
    this.media.budget(r.subject);
    const {revision,...data}=parse(edit,body);
    return this.mutate(r,async tx=>{
      const row=await this.current(tx,id,revision);
      await tx.cmsAsset.update({where:{id:row.id},data:{...data,revision:{increment:1}},select:{id:true}});
      await tx.auditEvent.create({data:{actor:r.subject.userId,object:row.id,action:"cms_image_updated",oldValues:{revision},newValues:{revision:revision+1}}});
    });
  }
  private async current(tx:Tx,id:string,version:number){
    const row=await tx.cmsAsset.findUnique({where:{publicId:ref(id)},select:{id:true,revision:true,_count:{select:{placements:true}}}});
    if(!row)throw new NotFoundException();
    if(row.revision!==version)throw new ReleaseError(409,{code:"stale_revision",message:"Reload the library before editing."});
    return row;
  }
  @Delete(":ref") delete(@Req()r:AuthRequest,@Param("ref")id:string,@Body()body:unknown){
    this.media.budget(r.subject);
    const {revision}=parse(remove,body);
    return this.mutate(r,async tx=>{
      const row=await this.current(tx,id,revision);
      if(row._count.placements)throw new ReleaseError(409,{code:"image_in_use",message:"This image belongs to a saved revision."});
      await tx.cmsAsset.delete({where:{id:row.id},select:{id:true}});
      await tx.auditEvent.create({data:{actor:r.subject.userId,object:row.id,action:"cms_image_deleted",oldValues:{revision}}});
    });
  }
  @Get(":ref/:variant") async file(@Param("ref")id:string,@Param("variant")variant:string,@Res()res:ServerResponse){
    if(variant!=="hero"&&variant!=="thumb")throw new NotFoundException();
    const row=await this.db.cmsAsset.findUnique({where:{publicId:ref(id)},select:{hero:variant==="hero",thumb:variant==="thumb"}});
    if(!row)throw new NotFoundException();
    res.writeHead(200,{"Content-Type":"image/webp","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",
      "Content-Security-Policy":"default-src 'none'; sandbox","Cross-Origin-Resource-Policy":"same-origin"});
    res.end(row[variant]);
  }
}
