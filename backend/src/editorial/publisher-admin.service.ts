import {checkImages,projected,richInput} from '../releases/rich-input.js';
import {variants} from '../media/media.service.js';
import { allocateSlug, followsHeadline, releaseId } from "../releases/links.js";
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { hashPassword, type Subject } from '../auth/identity.service.js';
import { AuthSettings } from '../auth/settings.js';
import { ClientService } from '../client/client.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { PermissionService } from '../permissions/permission.service.js';
import { PrismaService } from '../prisma.service.js';
import { patchFields } from '../releases/contracts.js';
import { ensureLaunch } from '../releases/entitlements.js';
import { ReleaseError } from '../releases/errors.js';
import { limits, wordCount, countText, extract, cleanRich } from '../releases/format.js';
import { editable, statuses } from '../releases/state.js';
import { parse, reason, revision, uuid } from './contracts.js';
import { EditorialService, object } from './editorial.service.js';

const filters = z.strictObject({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  q: z.string().trim().max(160).default(''),
});
const directoryInput = filters.extend({
  status: z.enum(['verified','unverified','pending_verification','suspended','denied']).optional(),
});
const articlesInput = filters.extend({publisher: uuid.optional(), status: z.enum(statuses).optional()});
const pageSize = 15;
const createInput = z.strictObject({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(12).max(256),
  organisation: z.string().trim().min(1).max(200),
});
const articleInput = patchFields.pick({
  title:true,summary:true,body:true,byline:true,location:true,boilerplate:true,seoTitle:true,seoDescription:true,
}).required().extend({revision,reason,publish:z.boolean(),bodyRich:richInput("story",30000).optional(),boilerplateRich:richInput("light",1500).optional()});

function matches(q: string): Prisma.OrganisationWhereInput {
  const text = {contains:q,mode:'insensitive' as const};
  return {OR:[{name:text},{memberships:{some:{revokedAt:null,user:{OR:[{name:text},{email:text}]}}}}]};
}

@Injectable()
export class PublisherAdminService {
  constructor(private readonly db: PrismaService, private readonly permissions: PermissionService,
    private readonly editorial: EditorialService, private readonly client: ClientService,
    private readonly settings: AuthSettings) {}

  async publishers(s: Subject, input: unknown) {
    await this.permissions.require(s,'publisher.manage');
    const {page,q,status}=parse(directoryInput,input);
    const where: Prisma.OrganisationWhereInput={
      ...(q?matches(q):{}), verificationStatus:status,
    };
    const [items,total]=await this.db.$transaction([
      this.db.organisation.findMany({where,skip:(page-1)*pageSize,take:pageSize,
        orderBy:[{createdAt:'desc'},{id:'desc'}],
        select:{id:true,name:true,verificationStatus:true,createdAt:true,slug:true,newsroomActive:true,newsroomSuspended:true,
          memberships:{where:{revokedAt:null},orderBy:{createdAt:'asc'},select:{role:true,user:{select:{name:true,email:true,status:true}}}},
          _count:{select:{releaseRows:true}}}}),
      this.db.organisation.count({where}),
    ]);
    return {items,total,page,pages:Math.ceil(total/pageSize)};
  }

  async articles(s: Subject,input:unknown) {
    await this.permissions.require(s,'article.manage');
    const {page,q,status,publisher}=parse(articlesInput,input);
    const text={contains:q,mode:'insensitive' as const};
    const where:Prisma.ReleaseWhereInput={
      organisationId:publisher,status,
      ...(q?{OR:[{title:text},{organisation:matches(q)}]}:{}),
    };
    const [items,total]=await this.db.$transaction([
      this.db.release.findMany({where,skip:(page-1)*pageSize,take:pageSize,
        orderBy:[{updatedAt:'desc'},{id:'desc'}],
        select:{id:true,title:true,slug:true,status:true,updatedAt:true,publishedAt:true,
          organisation:{select:{id:true,name:true,createdBy:true,memberships:{where:{userId:s.userId,revokedAt:null},select:{userId:true}}}}}}),
      this.db.release.count({where}),
    ]);
    const organisation=publisher?await this.db.organisation.findUnique({where:{id:publisher},select:{id:true,name:true}}):null;
    if(publisher&&!organisation)throw new NotFoundException();
    return {items:items.map(({organisation:org,...item})=>({...item,
      organisation:{id:org.id,name:org.name},own:org.createdBy===s.userId||org.memberships.length>0})),
      total,page,pages:Math.ceil(total/pageSize),organisation};
  }

  async read(s:Subject,key:string) {
    return this.db.$transaction(async tx=>{
      const id = await releaseId(tx,key);
      const {r}=await this.editorial.scope(tx,s,id,'article.manage');
      const {title,summary,body,byline,location,boilerplate,seoTitle,seoDescription,slug,status,revision,updatedAt}=r;
      const images=await tx.releaseMedia.findMany({where:{releaseId:r.id,organisationId:r.organisationId},orderBy:{position:"asc"},select:{position:true,hero:true,altText:true,caption:true,credit:true,asset:true}});
      return {id,title,summary,body,bodyRich:r.bodyRich,boilerplateRich:r.boilerplateRich,images:images.flatMap(i=>{
        const v=i.asset.processed&&variants(i.asset).hero;
        return v?[{publicId:i.asset.publicId,hero:i.hero,position:i.position,caption:i.caption,credit:i.credit,altText:i.altText,
          variants:{hero:{url:'/api/admin/articles/'+id+'/media/'+i.asset.id+'/hero',width:v.width,height:v.height}}}]:[];
      }),videoUrl:r.videoUrl,byline,location,boilerplate,seoTitle,seoDescription,slug,status,revision,updatedAt,
        organisation:{id:r.organisationId,name:r.organisation.name,status:r.organisation.verificationStatus},
        versions:r.releaseVersionRows.map(v=>({number:v.number,submittedAt:v.submittedAt,
          title:object(object(v.snapshot).content).title}))};
    });
  }

  async create(s:Subject,input:unknown) {
    await this.permissions.require(s,'publisher.manage');
    await this.permissions.require(s,'org.verify');
    const d=parse(createInput,input);
    const passwordHash=await hashPassword(d.password);
    const conflict=()=>new ReleaseError(409,{code:'publisher_exists',message:'That email is already in use or reserved. No existing account was changed.'});
    return this.db.$transaction(async tx=>{
      await this.permissions.lockActor(tx,s);
      await this.permissions.require(s,'publisher.manage',tx);
      await this.permissions.require(s,'org.verify',tx);
      const now=new Date(),ownerId=randomUUID();
      if([this.settings.values.ADMIN_EMAIL,this.settings.values.ADMIN_ACCOUNT_EMAIL].includes(d.email) ||
        await tx.staffInvitation.count({where:{email:d.email,revokedAt:null,consumedAt:null,expiresAt:{gt:now}}})) throw conflict();
      const created=await tx.authUser.createMany({data:[{id:ownerId,name:d.name,email:d.email,emailVerifiedAt:now}],skipDuplicates:true});
      if(!created.count) throw conflict();
      await tx.credential.create({data:{userId:ownerId,passwordHash}});
      const note='Publisher authorised directly by an administrator during account creation.';
      const org=await tx.organisation.create({data:{
        name:d.organisation,slug:this.client.newSlug(d.organisation),createdBy:ownerId,creationKey:randomUUID(),
        verificationStatus:'verified',verificationBy:s.userId,verificationAt:now,verificationNote:note,
        memberships:{create:{userId:ownerId,role:'client_owner'}},
        verificationDecisions:{create:{reviewerId:s.userId,previousStatus:'unverified',status:'verified',evidenceNote:note}},
      },select:{id:true,name:true}});
      await ensureLaunch(tx,org.id);
      await tx.auditEvent.create({data:{actor:s.userId,object:ownerId,organisationId:org.id,
        action:'publisher_created_by_admin',newValues:{name:org.name,status:'verified',role:'client_owner',reason:note}}});
      return org;
    });
  }

  async edit(s:Subject,id:string,input:unknown) {
    const parsed=articleInput.safeParse(input);
    if(!parsed.success)throw new ReleaseError(400,{code:'invalid_article',message:'Check the article fields. Use supported formatting and enter a change note of at least 10 characters.'});
    const {publish,revision:expected,reason:note,...fields}=parsed.data;
    return this.db.$transaction(async tx=>{
      const {r}=await this.editorial.scope(tx,s,id,'article.manage');
      if(r.revision!==expected || publish!==(r.status==='Published'))throw new ConflictException();
      if(r.organisation.verificationStatus==='suspended')throw new ForbiddenException();
      if(publish){
        await this.permissions.require(s,'release.publish',tx);
        this.permissions.requireFresh(await this.permissions.load(s,tx));
        if(r.organisation.verificationStatus!=='verified')throw new ForbiddenException();
      }
      const working=editable(r.status);
      if(!fields.bodyRich&&r.bodyRich&&fields.body===r.body)fields.bodyRich=cleanRich(r.bodyRich,"story",30000);
      if(!fields.boilerplateRich&&r.boilerplateRich&&fields.boilerplate===r.boilerplate)fields.boilerplateRich=cleanRich(r.boilerplateRich,"light",1500);
      if(fields.bodyRich){
        await checkImages(tx,r,fields.bodyRich);
        fields.body=extract(fields.bodyRich);
      }
      if(fields.boilerplateRich)fields.boilerplate=extract(fields.boilerplateRich);
      const words=fields.bodyRich?countText(fields.body):wordCount(fields.body);
      if(!fields.title.trim()||(!working&&(words<limits.bodyMin||words>limits.bodyMax)))
        throw new ReleaseError(400,{code:'invalid_article',message:'Enter a headline and use 50–800 words for submitted articles.'});
      if(Object.entries(fields).every(([key,value])=>JSON.stringify(r[key as keyof typeof fields]??'')===JSON.stringify(value)))
        throw new ReleaseError(400,{code:'no_changes',message:'Change at least one article field before saving.'});
      const owner={organisationId:r.organisationId,releaseId:id};
      const reopen=r.status==='Scheduled'||r.status==='Approved';
      const status=reopen?'InReview':r.status;
      let versionId:string|undefined;
      // Leave drafts editable and deletable. Submitted snapshots and review history are immutable.
      if(!working){
        const latest=r.releaseVersionRows[0];
        const source=publish&&r.publishedVersionId?r.releaseVersionRows.find(v=>v.id===r.publishedVersionId):latest;
        if(!source)throw new ReleaseError(409,{code:'missing_version',message:'This article has no saved source version. Its content was not changed.'});
        const base=object(source.snapshot);
        const {title,summary,body,byline,location,seoTitle,seoDescription,boilerplate}=fields;
        const next=await tx.releaseVersion.create({data:{...owner,number:latest.number+1,submittedById:s.userId,
          snapshot:{...base,content:{...object(base.content),title,summary,body,byline,location,bodyRich:fields.bodyRich??null,contentFormat:fields.bodyRich?1:0},
            seo:{...object(base.seo),title:seoTitle,description:seoDescription},boilerplate,boilerplateRich:fields.boilerplateRich??null,
            editorialEdit:{sourceVersion:source.number,editedAt:new Date().toISOString()}} as Prisma.InputJsonObject}});
        versionId=next.id;
        const media=await tx.versionMedia.findMany({where:{...owner,versionId:source.id},select:{assetId:true}});
        if(media.length)await tx.versionMedia.createMany({data:media.map(({assetId})=>({...owner,versionId:next.id,assetId}))});
        await tx.reviewRecord.create({data:{...owner,versionId:next.id,reviewerId:s.userId,
          decision:publish?'correction':'edit',comment:note}});
      }
      if(reopen)await tx.publishJob.updateMany({where:{releaseId:id,state:'pending'},data:{state:'cancelled'}});
      const slug = fields.title !== r.title && !r.firstSubmittedAt && !r.releaseVersionRows.length &&
        followsHeadline(r.organisation.name, r.title, r.slug)
        ? await allocateSlug(tx,r.organisation.name,fields.title,r) : r.slug;
      const updated=await tx.release.update({where:{id},data:{
        ...fields,...projected(fields),slug,status,revision:{increment:1},
        ...(reopen?{approvedVersionId:null,approvedRevision:null}:{}),
        ...(publish?{publishedVersionId:versionId}:{}),
      },select:{revision:true,status:true}});
      await tx.auditEvent.create({data:{actor:s.userId,object:id,organisationId:r.organisationId,
        action:publish?'article_correction_published':'article_edited',
        oldValues:{status:r.status,revision:r.revision},newValues:{...updated,reason:note,...(versionId?{versionId}:{})}}});
      return updated;
    });
  }
}
