import { Prisma } from "../generated/prisma/client.js";
import { cleanRich, extract } from "../releases/format.js";
import { checkImages } from "../releases/rich-input.js";
import { ConflictException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma.service.js';
import { EditorialService, object } from '../editorial/editorial.service.js';
import type { Subject } from '../auth/identity.service.js';
import { ClientNotifications } from '../client/notifications.service.js';
import { ClientService } from '../client/client.service.js';
import { readConfig } from '../config.js';
import { scheduleTime } from '../editorial/contracts.js';
@Injectable()
export class PublicationService {
  constructor(private readonly db: PrismaService, private readonly editorial: EditorialService, private readonly notifications: ClientNotifications, private readonly clients: ClientService) {}
  async schedule(s: Subject,id: string,revision: number,at?: string,timezone='Pacific/Auckland') {
    if (at && !readConfig(process.env).redisUrl) throw new ServiceUnavailableException();
    const instant=at?scheduleTime(at,timezone):new Date();
    const job=await this.db.$transaction(async tx=>{
      const {r}=await this.editorial.scope(tx,s,id,at?'release.schedule':'release.publish');
      if(r.revision!==revision || !['Approved','Scheduled'].includes(r.status) || !r.approvedVersionId || r.approvedRevision!==r.revision || r.releaseVersionRows[0]?.id!==r.approvedVersionId || r.organisation.verificationStatus!=='verified')throw new ConflictException('A current, approved version is required');
      const previous=await tx.publishJob.findFirst({where:{releaseId:id,state:'pending'}});
      await tx.publishJob.updateMany({where:{releaseId:id,state:'pending'},data:{state:'cancelled'}});
      const next=r.revision+1;
      await tx.release.update({where:{id},data:{status:'Scheduled',revision:next,approvedRevision:next}});
      const job=await tx.publishJob.create({data:{organisationId:r.organisationId,releaseId:id,versionId:r.approvedVersionId,approvedRevision:next,scheduledAt:instant,timezone,state:'pending',idempotencyKey:randomUUID()}});
      await tx.auditEvent.create({data:{actor:s.userId,organisationId:r.organisationId,object:id,action:at?'release_scheduled':'release_publish_requested',oldValues:{status:r.status,revision,scheduledAt:previous?.scheduledAt.toISOString()??null,timezone:previous?.timezone??null},newValues:{status:'Scheduled',versionId:job.versionId,jobId:job.id,scheduledAt:instant.toISOString(),timezone}}});
      if(at)await this.notifications.queue(tx,r.organisationId,'release_scheduled',r.title+' · '+instant.toISOString()+' · '+timezone,id);
      return job;
    });
    if(!at)await this.execute(job.id);
    return {jobId:job.id,scheduledAt:job.scheduledAt,timezone:job.timezone};
  }
  cancel(s: Subject,id: string,revision: number) {
    return this.db.$transaction(async tx=>{
      const {r}=await this.editorial.scope(tx,s,id,'release.cancel');
      if(r.status!=='Scheduled'||r.revision!==revision)throw new ConflictException();
      const previous=await tx.publishJob.findFirst({where:{releaseId:id,state:'pending'}});
      await tx.publishJob.updateMany({where:{releaseId:id,state:'pending'},data:{state:'cancelled'}});
      await tx.release.update({where:{id},data:{status:'Approved',revision:{increment:1},approvedRevision:r.revision+1}});
      await tx.auditEvent.create({data:{actor:s.userId,organisationId:r.organisationId,object:id,action:'release_schedule_cancelled',oldValues:{status:r.status,scheduledAt:previous?.scheduledAt.toISOString()??null,timezone:previous?.timezone??null},newValues:{status:'Approved',scheduledAt:null,timezone:null}}});
      return {cancelled:true};
    });
  }
  // Called only by the restricted worker or an authorised publish-now request. DB is authority.
  async execute(jobId: string) {
    return this.db.$transaction(async tx=>{
      const ref=await tx.publishJob.findUnique({where:{id:jobId}});if(!ref)return {published:false};
      await tx.$queryRaw`SELECT id FROM organisation WHERE id=${ref.organisationId}::uuid FOR UPDATE`;
      const job=await tx.publishJob.findUniqueOrThrow({where:{id:jobId}});
      if(job.state!=='pending')return {published:false};
      const [clock]=await tx.$queryRaw<{now:Date}[]>`SELECT clock_timestamp() AS now`;
      if(job.scheduledAt>clock.now)return {published:false};
      const r=await tx.release.findUniqueOrThrow({where:{id:job.releaseId},include:{organisation:true,releaseVersionRows:{orderBy:{number:'desc'},take:1}}});
      const version=r.releaseVersionRows[0];
      const approval=await tx.reviewRecord.findFirst({where:{releaseId:r.id,versionId:job.versionId,decision:'approve'},orderBy:{createdAt:'desc'}});
      if(r.status!=='Scheduled'||r.organisation.verificationStatus!=='verified'||!version||version.id!==job.versionId||r.approvedVersionId!==version.id||r.approvedRevision!==r.revision||job.approvedRevision!==r.revision||!approval){
        await tx.publishJob.update({where:{id:jobId},data:{state:'invalidated',error:'Approval, status or organisation eligibility changed'}});
        if(r.status==='Scheduled')await tx.release.update({where:{id:r.id},data:{status:'InReview',approvedVersionId:null,approvedRevision:null,revision:{increment:1}}});
        await tx.auditEvent.create({data:{action:'publication_invalidated',object:r.id,organisationId:r.organisationId,newValues:{jobId,versionId:job.versionId}}});
        await this.notifications.queue(tx,r.organisationId,'publication_blocked',r.title+' · Publication requires staff review.',r.id);
        return {published:false};
      }
      const snapshot=object(version.snapshot),content=object(snapshot.content),seo=object(snapshot.seo);
      if(typeof content.title!=='string'||typeof content.body!=='string')throw new ConflictException('Incomplete approved snapshot');
      const rich=content.bodyRich?cleanRich(content.bodyRich,"story",30000):null;
      if(rich)await checkImages(tx,r,rich);
      const url=readConfig(process.env).frontendUrl+'/press-releases/'+r.slug;
      await tx.release.update({where:{id:r.id},data:{status:'Published',publishedAt:clock.now,publishedVersionId:version.id,publicationUrl:url,revision:{increment:1},title:content.title,summary:typeof content.summary==='string'?content.summary:null,contentFormat:rich?1:0,bodyRich:rich??Prisma.DbNull,body:rich?extract(rich):content.body,byline:typeof content.byline==='string'?content.byline:null,seoTitle:typeof seo.title==='string'?seo.title:null,seoDescription:typeof seo.description==='string'?seo.description:null}});
      const categories={industries:(await tx.releaseIndustry.findMany({where:{releaseId:r.id},include:{industry:{select:{name:true,slug:true}}}})).map(x=>x.industry),locations:(await tx.releaseRegion.findMany({where:{releaseId:r.id},include:{region:{select:{name:true,slug:true}}}})).map(x=>x.region)};
      await tx.ownedReceipt.create({data:{releaseId:r.id,organisationId:r.organisationId,versionId:version.id,url,publishedAt:clock.now,status:'Published',categories,newsroom:r.organisation.newsroomActive&&!r.organisation.newsroomSuspended&&r.organisation.slug?readConfig(process.env).frontendUrl+'/newsroom/'+r.organisation.slug:null}});
      await tx.publishJob.update({where:{id:jobId},data:{state:'completed',attempts:{increment:1},error:null}});
      await tx.auditEvent.create({data:{organisationId:r.organisationId,object:r.id,action:'release_published',operator:'Publication worker',oldValues:{status:r.status},newValues:{status:'Published',versionId:version.id,jobId,url,publishedAt:clock.now.toISOString()}}});
      await this.notifications.queue(tx,r.organisationId,'release_published',content.title+' · '+url,r.id);
      return {published:true};
    });
  }
  withdraw(s: Subject,id: string,revision: number,reason: string) {
    return this.db.$transaction(async tx=>{
      const {r}=await this.editorial.scope(tx,s,id,'release.withdraw');
      if(r.status!=='Published'||r.revision!==revision)throw new ConflictException();
      await tx.release.update({where:{id},data:{status:'Withdrawn',featured:false,revision:{increment:1}}});
      await tx.ownedReceipt.updateMany({where:{releaseId:id},data:{status:'Withdrawn'}});
      await tx.auditEvent.create({data:{actor:s.userId,organisationId:r.organisationId,object:id,action:'release_withdrawn',oldValues:{status:'Published'},newValues:{status:'Withdrawn',reason}}});
      await this.notifications.queue(tx,r.organisationId,'release_withdrawn',r.title+' · '+reason,id);
      return {withdrawn:true};
    });
  }
  async receipt(s: Subject,id: string) {
    return this.db.$transaction(async tx=>{
      const {org}=await this.clients.own(tx,s,false,true);
      const r=await tx.release.findFirst({where:{id,organisationId:org.id},select:{id:true,status:true,title:true}});if(!r)throw new NotFoundException();
      const receipt=await tx.ownedReceipt.findFirst({where:{releaseId:id,organisationId:org.id}});
      const deliveries=await tx.notification.findMany({where:{organisationId:org.id,releaseId:id,recipientId:s.userId,event:{in:['release_published','release_withdrawn']}},select:{event:true,state:true,attempts:true,sentAt:true},orderBy:{createdAt:'desc'},take:30});
      return {release:r,receipt,deliveries,externalDistribution:[]};
    });
  }
}
