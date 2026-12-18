import {applySuggestion,cleanRich,convert} from '../releases/format.js';
import { releaseId } from "../releases/links.js";
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';
import { PermissionService } from '../permissions/permission.service.js';
import type { Subject } from '../auth/identity.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { ClientNotifications } from '../client/notifications.service.js';
import { decisionInput, parse, queueInput } from './contracts.js';
import { StoragePort } from '../media/storage.js';
import { variants } from '../media/media.service.js';
import { videoLink } from '../media/policy.js';
type Tx = Prisma.TransactionClient;
type ReviewSession = Awaited<ReturnType<PermissionService['load']>>;
const queueFields = {id:true,slug:true,title:true,status:true,revision:true,reviewEscalated:true,updatedAt:true,
  organisation:{select:{name:true,verificationStatus:true}},reviewAssignee:{select:{name:true}},
  releaseVersionRows:{take:1,orderBy:{number:'desc'},select:{number:true,submittedAt:true}},
} satisfies Prisma.ReleaseSelect;
const previewSize = 6;
const queueSize = 20;
const strings = (value: Prisma.JsonValue | undefined) => Array.isArray(value)
  ? value.filter((item): item is string => typeof item === 'string') : [];
const isTaxonomyId = (value: string) => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
export const object = (v: Prisma.JsonValue | undefined): Prisma.JsonObject => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
@Injectable()
export class EditorialService {
  constructor(private readonly db: PrismaService, private readonly permissions: PermissionService, private readonly notifications: ClientNotifications, private readonly storage: StoragePort) {}
  async context(s: Subject, authorized?: ReviewSession) {
    const session = authorized ?? await this.permissions.load(s);
    this.permissions.assertAllowed(session, 'release.review');
    return { userId: s.userId, administrator: session.user.staffAssignments.some(a=>a.role==='administrator'), passwordOnlyAdmin: session.passwordOnlyAdmin };
  }
  async scope(tx: Tx, s: Subject, id: string, permission = 'release.review') {
    const session = await this.permissions.lockActor(tx,s);
    await this.permissions.require(s,permission,tx);
    const ref = await tx.release.findUnique({where:{id},select:{organisationId:true}});
    if (!ref) throw new NotFoundException();
    await tx.$queryRaw`SELECT id FROM organisation WHERE id=${ref.organisationId}::uuid FOR UPDATE`;
    const r = await tx.release.findUniqueOrThrow({where:{id},include:{organisation:true,releaseVersionRows:{orderBy:{number:'desc'}},reviewAssignee:{select:{id:true,name:true}}}});
    return {r,admin:this.releaseAccess(s,session,r)};
  }
  private releaseAccess(s: Subject, session: ReviewSession, r: {organisationId:string;organisation:{createdBy:string|null};reviewAssigneeId:string|null;status:string}) {
    if (session.user.memberships.some(m=>m.organisationId===r.organisationId) || r.organisation.createdBy===s.userId) throw new ForbiddenException();
    const admin = session.user.staffAssignments.some(a=>a.role==='administrator');
    if (!admin && r.reviewAssigneeId!==s.userId && !(r.reviewAssigneeId===null && ['Submitted','Resubmitted'].includes(r.status))) throw new NotFoundException();
    return admin;
  }
  private async visibleReleases(s: Subject, authorized?: ReviewSession) {
    const session = authorized ?? await this.permissions.load(s);
    this.permissions.assertAllowed(session, 'release.review');
    const administrator = session.user.staffAssignments.some(a=>a.role==='administrator');
    const own = session.user.memberships;
    const where: Prisma.ReleaseWhereInput = {
      status:{not:'Draft'}, organisationId:{notIn:own.map(m=>m.organisationId)},
      organisation:{OR:[{createdBy:null},{createdBy:{not:s.userId}}]},
      ...(!administrator?{AND:[{OR:[{reviewAssigneeId:s.userId},{reviewAssigneeId:null,status:{in:['Submitted','Resubmitted']}}]}]}:{}),
    };
    return {where, administrator};
  }
  async dashboard(s: Subject, authorized?: ReviewSession) {
    const {where,administrator:admin}=await this.visibleReleases(s,authorized);
    const grouping={by:['status'],orderBy:{status:'asc'},where,_count:{_all:true}} satisfies Prisma.ReleaseGroupByArgs;
    const releaseReads=this.db.$transaction([
      this.db.release.groupBy(grouping),
      this.db.release.findMany({where:{AND:[where,{status:{in:['Submitted','Resubmitted','InReview']}}]},take:5,
        orderBy:[{updatedAt:'asc'},{id:'desc'}],select:{id:true,slug:true,title:true,status:true,updatedAt:true,releaseVersionRows:{take:1,orderBy:{number:'desc'},select:{submittedAt:true}},organisation:{select:{name:true}}}}),
      this.db.release.findMany({where,take:previewSize,orderBy:[{updatedAt:'desc'},{id:'desc'}],select:queueFields}),
    ],{isolationLevel:'RepeatableRead'});
    const overviewReads=admin?Promise.all([
      this.db.organisation.count({where:{verificationStatus:'pending_verification'}}),
      this.db.authUser.count({where:{createdAt:{gte:new Date(Date.now()-7*86400000)}}}),
      this.db.auditEvent.findMany({orderBy:{createdAt:'desc'},take:5,select:{action:true,createdAt:true}}),
    ]):null;
    const [[groups,attention,items],overview]=await Promise.all([releaseReads,overviewReads]);
    const total=groups.reduce((sum,row)=>sum+row._count._all,0);
    return {overview,counts:Object.fromEntries(groups.map(row=>[row.status,row._count._all])),total,attention,
      queue:{items,total,page:1,pages:Math.ceil(total/queueSize)}};
  }
  async queue(s: Subject, input: unknown, authorized?: ReviewSession) {
    const f=parse(queueInput,input),{where}=await this.visibleReleases(s,authorized);
    if(f.status)where.status=f.status;
    const and:Prisma.ReleaseWhereInput[]=[...(Array.isArray(where.AND)?where.AND:[])];
    const contains=(value:string)=>({contains:value,mode:'insensitive' as const});
    if(f.publisher)and.push({organisation:{name:contains(f.publisher)}});
    if(f.reviewer)and.push(f.reviewer==='unassigned'?{reviewAssigneeId:null}:{reviewAssignee:{name:contains(f.reviewer)}});
    if(f.industry)and.push({releaseIndustryRows:{some:{industry:{name:contains(f.industry)}}}});
    if(f.location)and.push({OR:[{releaseRegionRows:{some:{region:{name:contains(f.location)}}}},{releaseCityRows:{some:{city:{name:contains(f.location)}}}}]});
    if(f.from||f.to)and.push({updatedAt:{...(f.from?{gte:new Date(f.from)}:{}),...(f.to?{lt:new Date(Date.parse(f.to)+86400000)}:{})}});
    where.AND=and;
    if(f.q)where.OR=[{title:{contains:f.q,mode:'insensitive'}},{organisation:{name:{contains:f.q,mode:'insensitive'}}},{organisation:{memberships:{some:{revokedAt:null,user:{OR:[{name:{contains:f.q,mode:'insensitive'}},{email:{contains:f.q,mode:'insensitive'}}]}}}}}];
    const [items,total]=await this.db.$transaction([
      this.db.release.findMany({where,skip:(f.page-1)*queueSize,take:queueSize,orderBy:[{[f.sort]:f.direction},{id:f.direction}],select:queueFields}),
      this.db.release.count({where}),
    ]);
    return {items,total,page:f.page,pages:Math.ceil(total/queueSize)};
  }
  detail(s: Subject,key: string) {
    return this.db.$transaction(async tx=>{
      const session=await this.permissions.load(s,tx);
      this.permissions.assertAllowed(session,'release.review');
      const id = await releaseId(tx,key);
      const r=await tx.release.findUnique({where:{id},select:{id:true,slug:true,title:true,status:true,revision:true,featured:true,approvedVersionId:true,
        organisationId:true,reviewAssigneeId:true,organisation:{select:{name:true,verificationStatus:true,createdBy:true}},
        releaseVersionRows:{orderBy:{number:'desc'},select:{id:true,number:true,submittedAt:true,snapshot:true}},
        reviewAssignee:{select:{id:true,name:true}},
      }});
      if(!r)throw new NotFoundException();
      const admin=this.releaseAccess(s,session,r);
      const snapshots=r.releaseVersionRows.map(version=>object(object(version.snapshot).taxonomy));
      const ids=(kind:string)=>[...new Set(snapshots.flatMap(t=>typeof t[kind]==='string'?[t[kind]]:strings(t[kind])).filter(isTaxonomyId))];
      const industryIds=ids('industries'),regionIds=ids('region'),cityIds=ids('city'),topicIds=ids('topics');
      const [history,links,industries,regions,cities,topics,jobs,schedule]=await Promise.all([
        tx.reviewRecord.findMany({where:{releaseId:id},orderBy:[{createdAt:'asc'},{id:'asc'}],select:{id:true,decision:true,comment:true,suggestion:true,checklist:true,versionId:true,createdAt:true,reviewer:{select:{name:true}}}}),
        tx.versionMedia.findMany({where:{releaseId:id,organisationId:r.organisationId},include:{asset:true}}),
        industryIds.length?tx.industry.findMany({where:{id:{in:industryIds}},select:{id:true,name:true}}):[],
        regionIds.length?tx.region.findMany({where:{id:{in:regionIds}},select:{id:true,name:true}}):[],
        cityIds.length?tx.city.findMany({where:{id:{in:cityIds}},select:{id:true,name:true}}):[],
        topicIds.length?tx.topic.findMany({where:{id:{in:topicIds}},select:{id:true,name:true}}):[],
        tx.publishJob.findMany({where:{releaseId:id},orderBy:{scheduledAt:'desc'},take:10,select:{id:true,state:true,attempts:true,error:true,scheduledAt:true,timezone:true}}),
        tx.publishJob.findFirst({where:{releaseId:id,state:'pending'},select:{id:true,scheduledAt:true,timezone:true,state:true}}),
      ]);
      const labels=(rows:{id:string;name:string}[])=>new Map(rows.map(row=>[row.id,row.name]));
      const industryNames=labels(industries),regionNames=labels(regions),cityNames=labels(cities),topicNames=labels(topics);
      const classification=(snapshot:Prisma.JsonValue)=>{
        const t=object(object(snapshot).taxonomy);
        return {industries:strings(t.industries).map(id=>industryNames.get(id)??'Unavailable category'),region:typeof t.region==='string'?regionNames.get(t.region)??null:null,
          city:typeof t.city==='string'?cityNames.get(t.city)??null:null,topics:strings(t.topics).map(id=>topicNames.get(id)??'Unavailable topic'),tags:strings(t.tags)};
      };
      const linksByVersion=new Map(links.map(link=>[link.versionId+':'+link.assetId,link]));
      const mediaFor=(versionId:string,snapshot:Prisma.JsonValue)=>{
        const media=object(object(snapshot).media),images=Array.isArray(media.images)?media.images:[];
        let videoUrl:string|null=null;
        try{if(typeof media.videoUrl==='string')videoUrl=videoLink(media.videoUrl);}catch{/* Invalid legacy video links are omitted. */}
        return {videoUrl,images:images.flatMap(value=>{
          const meta=object(value),link=typeof meta.assetId==='string'?linksByVersion.get(versionId+':'+meta.assetId):undefined;if(!link)return [];
          const stored=variants(link.asset);
          return [{id:link.assetId,publicId:link.asset.publicId,altText:String(meta.altText??''),caption:String(meta.caption??''),credit:String(meta.credit??''),hero:meta.hero===true,position:Number(meta.position??0),variants:Object.fromEntries(['thumb','hero','social'].filter(k=>stored[k]).map(k=>[k,{url:`/api/admin/releases/${id}/versions/${versionId}/media/${link.assetId}/${k}`,width:stored[k].width,height:stored[k].height}]))}];
        })};
      };
      return {id:r.id,slug:r.slug,title:r.title,status:r.status,revision:r.revision,featured:r.featured,assignee:r.reviewAssignee,approvedVersionId:r.approvedVersionId,
        company:{name:r.organisation.name,verificationStatus:r.organisation.verificationStatus},
        versions:r.releaseVersionRows.map(v=>({id:v.id,number:v.number,submittedAt:v.submittedAt,snapshot:v.snapshot,classification:classification(v.snapshot),media:mediaFor(v.id,v.snapshot)})),history,administrator:admin,
        jobs,schedule};
    // A consistent review snapshot needs no write locks on the actor or organisation.
    },{isolationLevel:'RepeatableRead'});
  }
  assign(s: Subject,id: string,revision: number,assigneeId: string) {
    return this.db.$transaction(async tx=>{
      const {r,admin}=await this.scope(tx,s,id);
      if (r.revision!==revision || !['Submitted','Resubmitted','InReview'].includes(r.status)) throw new ConflictException();
      if (!admin && (assigneeId!==s.userId || (r.reviewAssigneeId && r.reviewAssigneeId!==s.userId))) throw new ForbiddenException();
      const assignee=await tx.authUser.findFirst({where:{id:assigneeId,status:'active',emailVerifiedAt:{not:null},staffAssignments:{some:{role:{in:['administrator','editor']},revokedAt:null}}}});
      if (!assignee || await tx.organisationMembership.count({where:{userId:assigneeId,organisationId:r.organisationId,revokedAt:null}}) || r.organisation.createdBy===assigneeId) throw new ForbiddenException();
      const v=r.releaseVersionRows[0]; if(!v)throw new ConflictException();
      await tx.release.update({where:{id},data:{reviewAssigneeId:assigneeId,reviewEscalated:false,status:'InReview',revision:{increment:1}}});
      await tx.reviewRecord.create({data:{organisationId:r.organisationId,releaseId:id,versionId:v.id,reviewerId:s.userId,decision:'assigned',comment:assignee.name,checklist:{assigneeId}}});
      await tx.auditEvent.create({data:{actor:s.userId,organisationId:r.organisationId,object:id,action:'review_assigned',oldValues:{assigneeId:r.reviewAssigneeId,status:r.status},newValues:{assigneeId,versionId:v.id,status:'InReview'}}});
      return {assigned:true};
    });
  }
  async decide(s: Subject,id: string,input: unknown) {
    const d=parse(decisionInput,input);
    const permission=d.action==='approve'?'release.approve':d.action==='reject'?'release.reject':d.action==='changes'?'release.requestChanges':'release.review';
    const organisationId=await this.db.$transaction(async tx=>{
      const {r,admin}=await this.scope(tx,s,id,permission),v=r.releaseVersionRows[0];
      if(r.revision!==d.revision || !v || v.id!==d.versionId) throw new ConflictException();
      if(!admin && r.reviewAssigneeId!==s.userId)throw new ForbiddenException();
      if(d.action==='reopen'){
        if(!admin || !['Approved','Scheduled'].includes(r.status))throw new ForbiddenException();
      } else if(r.status!=='InReview')throw new ConflictException();
      if(d.action!=='approve' && d.comment.length<10)throw new ConflictException('A detailed reason is required');
      if(d.action==='approve' && (!d.checklist || !Object.values(d.checklist).every(Boolean) || r.organisation.verificationStatus!=='verified'))throw new ConflictException('Complete the checklist and verify the organisation');
      if(d.suggestion){
        const body=object(object(v.snapshot).content);
        const rich=body.bodyRich?cleanRich(body.bodyRich,'story',30000):convert(String(body.body??''),true);
        if(d.action!=='changes'||d.suggestion.quote===d.suggestion.replacement||!applySuggestion(rich,d.suggestion))
          throw new ConflictException('Choose one unique passage within a single run of text.');
      }
      const status=d.action==='approve'?'Approved':d.action==='changes'?'ChangesRequested':d.action==='reject'?'Rejected':d.action==='reopen'?'InReview':r.status;
      const policy=await tx.editorialDocument.findUnique({where:{key:'guidelines'},select:{revision:true}});
      await tx.reviewRecord.create({data:{organisationId:r.organisationId,releaseId:id,versionId:v.id,reviewerId:s.userId,decision:d.action,suggestion:d.suggestion,comment:d.comment||null,checklist:d.checklist?{...d.checklist,guidelinesRevision:policy?.revision??0}:Prisma.JsonNull}});
      await tx.publishJob.updateMany({where:{releaseId:id,state:'pending'},data:{state:'cancelled'}});
      await tx.release.update({where:{id},data:{status,revision:{increment:1},...(d.action==='escalate'?{reviewEscalated:true,reviewAssigneeId:null}:status!=='InReview'?{reviewEscalated:false}:{}),approvedVersionId:d.action==='approve'?v.id:null,approvedRevision:d.action==='approve'?r.revision+1:null}});
      await tx.auditEvent.create({data:{actor:s.userId,organisationId:r.organisationId,object:id,action:'review_'+d.action,oldValues:{status:r.status,revision:r.revision},newValues:{status,versionId:v.id,revision:r.revision+1}}});
      if(['approve','changes','reject'].includes(d.action))await this.notifications.queue(tx,r.organisationId,d.action==='approve'?'release_approved':d.action==='changes'?'release_changes_requested':'release_rejected',r.title+(d.comment?' · '+d.comment:''),id);
      return r.organisationId;
    });
    return {confirmed:true,organisationId};
  }
  async file(s: Subject,id: string,versionId: string|null,assetId: string,variant: string) {
    const asset=await this.db.$transaction(async tx=>{
      if(versionId===null){
        const {r}=await this.scope(tx,s,id,'article.manage');
        const link=await tx.releaseMedia.findFirst({where:{releaseId:id,organisationId:r.organisationId,assetId,asset:{processed:true}},include:{asset:true}});
        return link?.asset;
      }
      await this.scope(tx,s,id);
      const link=await tx.versionMedia.findFirst({where:{releaseId:id,versionId,assetId},include:{asset:true}});
      return link?.asset;
    });
    const v=asset&&variants(asset)[variant];if(!v || !['thumb','hero','social'].includes(variant))throw new NotFoundException();
    try{return {bytes:await this.storage.get(v.key),mime:v.mime};}catch{throw new NotFoundException();}
  }
}
