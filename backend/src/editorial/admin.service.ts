import {snapshotImages,imageRevisions,placementSelection,figures} from "./cms-images.js";
import {plainTextOnly} from "../releases/format.js";
import {richInput} from '../releases/rich-input.js';
import {extract} from '../releases/format.js';
import {auditQuery,reports,subscribers,unsubscribe,inbox} from './operations.js';
import {catalog,changePlan,editCopy,packageAction,pageKey,writeCopy} from './content.js';
import { IdentityService } from '../auth/identity.service.js';
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';
import { PermissionService } from '../permissions/permission.service.js';
import type { Subject } from '../auth/identity.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { z } from 'zod';
import { featureInput, CategoryInUse, parse, revision, reason } from './contracts.js';
import { kinds, lockTerms, operate, operation, saveTerm, slugEditing, termInput, termPath, terms } from './taxonomy.js';
const safeKeys=new Set(['status','role','revision','versionId','jobId','assigneeId','scheduledAt','timezone','publishedAt','featured','suspended','key','kind']);
const safeValues=(v: Prisma.JsonValue)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).filter(([k,value])=>safeKeys.has(k)&&(['boolean','number'].includes(typeof value)||typeof value==='string'&&/^[a-zA-Z0-9_./:+-]{1,64}$/.test(value)))):null;
@Injectable()
export class AdminService {
  constructor(private readonly db: PrismaService,private readonly permissions: PermissionService,private readonly identity: IdentityService) {}
  private write<T>(s:Subject,permission:string,run:(tx:Prisma.TransactionClient)=>Promise<T>){
    return this.db.$transaction(async tx=>{await this.permissions.lockActor(tx,s);await this.permissions.require(s,permission,tx);return run(tx);});
  }
  copy(s:Subject,name:string,body?:unknown,writing=false){
    const key=parse(pageKey,name);
    return this.write(s,key==='settings'?'settings.manage':'content.manage',tx=>
      writing?writeCopy(tx,s.userId,key,body):editCopy(tx,key));
  }
  packages(s:Subject,body?:unknown,writing=false){
    return this.write(s,'packages.manage',async tx=>{
      if(!writing)return catalog(tx);
      this.permissions.requireFresh(await this.permissions.load(s,tx));
      return changePlan(tx,s.userId,parse(packageAction,body));
    });
  }
  async organisations(s:Subject,input:unknown){
    const {page,q,status,id}=parse(z.strictObject({
      page:z.coerce.number().int().min(1).max(10000).default(1),q:z.string().trim().max(160).optional(),id:z.uuid().optional(),
      status:z.enum(['pending_verification','unverified','verified','denied','suspended']).optional(),
    }),input);
    const where:Prisma.OrganisationWhereInput={id,verificationStatus:status,...(q?{name:{contains:q,mode:'insensitive'}}:{})};
    await this.permissions.require(s,'org.verify');
    const [items,total]=await this.db.$transaction([this.db.organisation.findMany({where,skip:(page-1)*20,take:20,orderBy:[{createdAt:'desc'},{id:'desc'}],select:{id:true,name:true,slug:true,website:true,legalName:true,verificationStatus:true,newsroomActive:true,newsroomSuspended:true,description:true,verificationNote:true,rejectionReason:true,...(id?{
      entitlementRows:{where:{validUntil:null},select:{package:{select:{code:true}},overrides:true}},
      memberships:{where:{revokedAt:null},select:{role:true,user:{select:{name:true,status:true}}}},
      releaseRows:{take:20,orderBy:{updatedAt:'desc' as const},select:{slug:true,title:true,status:true}},
    }:{}),verificationDecisions:{take:5,orderBy:{decidedAt:'desc'},select:{status:true,evidenceNote:true,rejectionReason:true,decidedAt:true}}}}),this.db.organisation.count({where})]);
    return {items,page,pages:Math.ceil(total/20)};
  }
  async staff(s:Subject){
    await this.permissions.require(s,'staff.invite');
    const items=await this.db.authUser.findMany({where:{staffAssignments:{some:{revokedAt:null}}},select:{id:true,name:true,email:true,status:true,staffAssignments:{where:{revokedAt:null},select:{role:true,grantedAt:true}}},orderBy:{name:'asc'},take:200});
    const invitations=await this.db.staffInvitation.findMany({take:100,orderBy:{createdAt:'desc'},select:{id:true,email:true,role:true,createdAt:true,expiresAt:true,consumedAt:true,revokedAt:true}});
    return {invitations:invitations.map(i=>({id:i.id,email:i.email,role:i.role,createdAt:i.createdAt,status:i.consumedAt?'Accepted':i.revokedAt?'Revoked':i.expiresAt<=new Date()?'Expired':'Pending'})),items:items.map(user=>({...user,email:this.permissions.staffLoginEmail(user.email),passwordOnlyAdmin:this.permissions.environmentAdminPasswordOnly(user.email,user.staffAssignments,new Date())}))};
  }
  async readers(s:Subject){
    await this.permissions.require(s,'reader.aggregate');
    // No individual saves, follows or reading history leave this aggregate endpoint.
    const [total,verified,suspended,saves,follows,newsletter]=await this.db.$transaction([this.db.authUser.count(),this.db.authUser.count({where:{emailVerifiedAt:{not:null}}}),this.db.authUser.count({where:{status:'suspended'}}),this.db.bookmark.count(),this.db.follow.count(),this.db.readerPreference.count({where:{newsletterOptIn:true}})]);
    return {total,verified,suspended,saves,follows,newsletter};
  }
  directory(s:Subject,input:unknown){
    const {q,role,page,reason:note}=parse(z.strictObject({reason,q:z.string().trim().max(120),role:z.enum(['reader','publisher']),page:z.number().int().positive().max(10000)}),input);
    if(process.env.ADMIN_ACCOUNT_DIRECTORY!=='true')throw new ForbiddenException();
    return this.write(s,'reader.aggregate',async tx=>{
      this.permissions.requireFresh(await this.permissions.load(s,tx));
      const where:Prisma.AuthUserWhereInput={staffAssignments:{none:{revokedAt:null}},
        memberships:role==='publisher'?{some:{revokedAt:null}}:{none:{revokedAt:null}},
        name:{contains:q,mode:'insensitive'}};
      const items=await tx.authUser.findMany({where,orderBy:[{name:'asc'},{id:'asc'}],take:20,skip:(page-1)*20,
        select:{name:true,status:true,email:true,emailVerifiedAt:true}});
      await tx.auditEvent.create({data:{actor:s.userId,action:'account_directory_viewed',newValues:{reason:note,page,role}}});
      return {items:items.map(t=>({name:t.name,status:t.status,verified:!!t.emailVerifiedAt,hint:t.email[0]+'…'})),page,pages:Math.ceil(await tx.authUser.count({where})/20)};
    });
  }
  async resend(s:Subject,id:string,note:string){
    const email=await this.write(s,'reader.aggregate',async tx=>{
      this.permissions.requireFresh(await this.permissions.load(s,tx));
      const user=await tx.authUser.findFirst({where:{id,status:'active',emailVerifiedAt:null,staffAssignments:{none:{revokedAt:null}}},select:{email:true}});
      if(!user)throw new NotFoundException();
      if(await tx.auditEvent.count({where:{action:'admin_verification_requested',object:id,createdAt:{gt:new Date(Date.now()-3600000)}}})>=3)throw new ConflictException();
      await tx.auditEvent.create({data:{actor:s.userId,object:id,action:'admin_verification_requested',newValues:{reason:note}}});
      return user.email;
    });
    await this.identity.request(email,'verify_email');
    return {accepted:true};
  }
  lookup(s:Subject,input:unknown,exporting=false){
    const d=parse(z.strictObject({email:z.string().trim().toLowerCase().max(254).pipe(z.email()),reason}),input);
    return this.write(s,'reader.aggregate',async tx=>{
      if(exporting)this.permissions.requireFresh(await this.permissions.load(s,tx));
      const user=await tx.authUser.findUnique({where:{email:d.email},select:{id:true,email:true,name:true,status:true,emailVerifiedAt:true,createdAt:true,staffAssignments:{where:{revokedAt:null},select:{role:true}},memberships:{where:{revokedAt:null},select:{role:true,organisation:{select:{name:true}}}},
        ...(!exporting?{sessions:{where:{expiresAt:{gt:new Date()}},orderBy:{createdAt:'desc' as const},take:20,select:{createdAt:true,expiresAt:true}}}:{})}});
      await tx.auditEvent.create({data:{actor:s.userId,object:user?.id,action:exporting?'reader_operational_export':'reader_operational_lookup',newValues:{reason:d.reason,found:!!user}}});
      return {user};
    });
  }
  status(s:Subject,id:string,status:'active'|'suspended',note:string){
    return this.write(s,status==='active'?'reader.restore':'reader.suspend',async tx=>{
      if(id===s.userId||await tx.staffAssignment.count({where:{userId:id,revokedAt:null}}))throw new ForbiddenException();
      await tx.$queryRaw`SELECT id FROM auth_user WHERE id=${id}::uuid FOR UPDATE`;
      const user=await tx.authUser.findUnique({where:{id}});if(!user)throw new NotFoundException();
      if(user.status===status)throw new ConflictException();
      await tx.authUser.update({where:{id},data:{status}});
      if(status==='suspended'){await tx.authSession.deleteMany({where:{userId:id}});await tx.authChallenge.deleteMany({where:{userId:id}});}
      await tx.auditEvent.create({data:{actor:s.userId,object:id,action:'reader_'+status,oldValues:{status:user.status},newValues:{status,reason:note}}});
      return {status};
    });
  }
  reports(s:Subject,input:unknown){
    return this.write(s,'reports.read',tx=>reports(tx,input));
  }
  audience(s:Subject,action:'inbox'|'subscribers'|'unsubscribe',input:unknown){
    return this.write<unknown>(s,action==='inbox'?'inbox.manage':'subscribers.manage',async tx=>{
      this.permissions.requireFresh(await this.permissions.load(s,tx));
      if(action==='inbox')return inbox(tx,s.userId,input);
      if(action==='unsubscribe')return unsubscribe(tx,s.userId,input);
      return subscribers(tx,s.userId,input);
    });
  }
  async audit(s:Subject,input:unknown){
    const {page,actor,object,action,from,to}=parse(auditQuery,input);
    const where:Prisma.AuditEventWhereInput={actor,object,action:action?{contains:action,mode:'insensitive'}:undefined,
      createdAt:{gte:from?new Date(from):undefined,lt:to?new Date(Date.parse(to)+86400000):undefined}};
    return this.write(s,'audit.read',async tx=>{
      const [rows,total]=await Promise.all([tx.auditEvent.findMany({where,skip:(page-1)*30,take:30,orderBy:[{createdAt:'desc'},{id:'desc'}]}),tx.auditEvent.count({where})]);
      await tx.auditEvent.create({data:{actor:s.userId,action:'audit_viewed',newValues:{page}}});
      return {items:rows.map(r=>({id:r.id,actor:r.actor,action:r.action,object:r.object,createdAt:r.createdAt,organisationId:r.organisationId,oldValues:safeValues(r.oldValues),newValues:safeValues(r.newValues)})),page,pages:Math.ceil(total/30)};
    });
  }
  async taxonomy(s:Subject){
    await this.permissions.require(s,'taxonomy.manage');
    const entries=await Promise.all(kinds.options.map(async kind=>[kind,(await terms(this.db,kind)).filter(t=>!t.mergedInto)]));
    return {...Object.fromEntries(entries),slugEditing:slugEditing()};
  }
  taxonomyWrite(s:Subject,input:unknown){
    const d=parse(termInput,input);
    return this.write(s,'taxonomy.manage',async tx=>{
      const row=await saveTerm(tx,d);
      await tx.auditEvent.create({data:{actor:s.userId,object:row.id,action:'taxonomy_'+(d.id?'updated':'created'),newValues:{kind:d.kind,name:row.name,slug:row.slug}}});return row;
    }).catch((error:unknown)=>{if(error instanceof Prisma.PrismaClientKnownRequestError){if(error.code==='P2002')throw new ConflictException();if(error.code==='P2025')throw new NotFoundException();}throw error;});
  }
  taxonomyAction(s:Subject,input:unknown){
    const d=parse(operation,input);
    return this.write(s,'taxonomy.manage',async tx=>{
      const result=await operate(tx,d);
      await tx.auditEvent.create({data:{actor:s.userId,object:d.id,action:'taxonomy_'+d.action,newValues:{kind:d.kind,...result}}});
      return result;
    }).catch((e:unknown)=>{
      if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2002')throw new ConflictException();
      throw e;
    });
  }
  taxonomyDelete(s:Subject,inputKind:unknown,id:string){
    const kind=parse(kinds,inputKind);
    return this.write(s,'taxonomy.manage',async tx=>{
      await lockTerms(tx);
      const row=(await terms(tx,kind,true)).find(t=>t.id===id);
      if(!row)throw new NotFoundException();
      if(row.mergedInto||await tx.taxonomyAlias.count({where:{target:await termPath(tx,kind,row)}}))throw new CategoryInUse();
      if(kind==='region'&&await tx.readerProfile.count({where:{location:row.slug}}))throw new CategoryInUse();
      if(kind==='topic'&&await tx.readerPreference.count({where:{topics:{has:row.slug}}}))throw new CategoryInUse();
      if(kind==='tag'&&await tx.releaseVersion.count({where:{snapshot:{path:['taxonomy','tags'],array_contains:[row.slug]}}}))throw new CategoryInUse();
      const linked=kind==='industry'?await tx.releaseIndustry.count({where:{industryId:id}}):kind==='region'?await tx.releaseRegion.count({where:{regionId:id}}):kind==='city'?await tx.releaseCity.count({where:{cityId:id}}):kind==='topic'?await tx.releaseTopic.count({where:{topicId:id}}):await tx.releaseTag.count({where:{tagId:id}});
      const key={industry:'industries',region:'region',city:'city',topic:'topics',tag:'tags'}[kind];
      const historical=await tx.releaseVersion.count({where:{snapshot:{path:['taxonomy',key],...(['region','city'].includes(kind)?{equals:id}:{array_contains:[id]})}}});
      const followed=['industry','region','city'].includes(kind)&&await tx.follow.count({where:{targetId:id,targetType:kind==='industry'?'industry':'location'}});
      const hasCities=kind==='region'&&await tx.city.count({where:{regionId:id}});
      const classified=kind==='industry'?await tx.organisation.count({where:{industrySlug:row.slug}}):kind==='region'?await tx.organisation.count({where:{regionSlug:row.slug}}):0;
      if(linked||historical||followed||hasCities||classified)throw new CategoryInUse();
      if(kind==='industry')await tx.industry.delete({where:{id}});
      else if(kind==='region')await tx.region.delete({where:{id}});
      else if(kind==='city')await tx.city.delete({where:{id}});
      else if(kind==='topic')await tx.topic.delete({where:{id}});
      else await tx.tag.delete({where:{id}});
      await tx.auditEvent.create({data:{actor:s.userId,object:id,action:'taxonomy_deleted',oldValues:{kind,name:row.name,slug:row.slug}}});
      return {deleted:true};
    }).catch((error:unknown)=>{
      if(error instanceof Prisma.PrismaClientKnownRequestError){
        if(error.code==='P2003')throw new CategoryInUse();
        if(error.code==='P2025')throw new NotFoundException();
      }
      throw error;
    });
  }
  async guidelines(s:Subject){
    await this.permissions.require(s,"content.manage");
    const doc=await this.db.editorialDocument.findUnique({where:{key:"guidelines"}});
    const rows=await this.db.editorialDocumentRevision.findMany({where:{key:"guidelines"},orderBy:{revision:"desc"},take:10,
      select:{revision:true,body:true,rich:true,updatedAt:true,placements:{select:placementSelection}}});
    return {...doc,history:rows.map(({placements,...row})=>({...row,...figures(placements,true)}))};
  }
  guidelinesWrite(s:Subject,input:unknown){
    const d=parse(z.strictObject({revision,imageRevisions,body:z.string().trim().max(20000).refine(plainTextOnly),rich:richInput("page",20000).optional()})
      .transform(v=>v.rich?{...v,body:extract(v.rich)}:v).refine(v=>v.body.length>=20),input);
    const rich=d.rich??Prisma.DbNull;
    return this.write(s,'content.manage',async tx=>{
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(58201320)::text`;
      const old=await tx.editorialDocument.findUnique({where:{key:'guidelines'}});
      if((old?.revision??0)!==d.revision)throw new ConflictException();
      const row=await tx.editorialDocument.upsert({where:{key:'guidelines'},create:{key:'guidelines',body:d.body,rich,updatedBy:s.userId},update:{body:d.body,rich,updatedBy:s.userId,revision:{increment:1}}});
      await tx.editorialDocumentRevision.create({data:{key:row.key,revision:row.revision,body:row.body,rich,updatedBy:s.userId}});
      await snapshotImages(tx,row.key,row.revision,{bodyRich:d.rich},d.imageRevisions);
      await tx.auditEvent.create({data:{actor:s.userId,action:'guidelines_updated',oldValues:{revision:old?.revision??0},newValues:{revision:row.revision}}});return row;
    });
  }
  newsroom(s:Subject,id:string,suspended:boolean,note:string,description?:string){
    return this.write(s,'taxonomy.manage',async tx=>{
      await tx.$queryRaw`SELECT id FROM organisation WHERE id=${id}::uuid FOR UPDATE`;
      const old=await tx.organisation.findUnique({where:{id}});if(!old)throw new NotFoundException();
      await tx.organisation.update({where:{id},data:{newsroomSuspended:suspended,...(description!==undefined?{description}:{})}});
      await tx.auditEvent.create({data:{actor:s.userId,organisationId:id,object:id,action:'newsroom_moderated',oldValues:{suspended:old.newsroomSuspended,description:old.description},newValues:{suspended,reason:note,description:description??old.description}}});return {suspended};
    });
  }
  async curation(s:Subject){
    await this.permissions.require(s,'release.feature');
    const items=await this.db.release.findMany({where:{status:'Published',featured:true},
      orderBy:[{featureRank:'asc'},{publishedAt:'desc'}],select:{id:true,slug:true,title:true,featureRank:true,featureStart:true,featureEnd:true}});
    const doc=await this.db.editorialDocument.findUnique({where:{key:'home'}});
    return {items,sections:doc?JSON.parse(doc.body):null};
  }
  sections(s:Subject,sections:string[]){
    return this.write(s,'release.feature',async tx=>{
      const key='home',body=JSON.stringify(sections),updatedBy=s.userId;
      const doc=await tx.editorialDocument.upsert({where:{key},create:{key,body,updatedBy},update:{body,updatedBy,revision:{increment:1}}});
      await tx.editorialDocumentRevision.create({data:{key,body,updatedBy,revision:doc.revision}});
      await tx.auditEvent.create({data:{actor:s.userId,action:'homepage_updated',newValues:{key,revision:doc.revision}}});
      return {sections};
    });
  }
  feature(s:Subject,id:string,d:z.infer<typeof featureInput>){
    const {featured,reason:note,...settings}=d;
    return this.write(s,'release.feature',async tx=>{
      const ref=await tx.release.findUnique({where:{id}});if(!ref)throw new NotFoundException();
      await tx.$queryRaw`SELECT id FROM organisation WHERE id=${ref.organisationId}::uuid FOR UPDATE`;
      const row=await tx.release.findUniqueOrThrow({where:{id}});if(row.status!=='Published')throw new ConflictException();
      await tx.release.update({where:{id},data:{featured,featuredAt:featured?new Date():null,...(featured?settings:{featureRank:0,featureStart:null,featureEnd:null})}});
      await tx.auditEvent.create({data:{actor:s.userId,organisationId:row.organisationId,object:id,action:'release_featured',oldValues:{featured:row.featured},newValues:{featured,reason:note,...settings}}});return {featured};
    });
  }
}
