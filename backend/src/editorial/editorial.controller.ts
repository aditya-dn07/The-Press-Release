import {featureInput,homeInput} from './contracts.js';
import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, Req, Res } from '@nestjs/common';
import type { ServerResponse } from 'node:http';
import { z } from 'zod';
import type { AuthRequest } from '../auth/http-security.js';
import { RequirePermission } from '../permissions/permission.guard.js';
import { EditorialService } from './editorial.service.js';
import { AdminService } from './admin.service.js';
import { PublicationService } from '../publishing/publication.service.js';
import { parse, reason, revision, uuid } from './contracts.js';
@Controller('admin')
export class EditorialController {
  constructor(private readonly reviews:EditorialService,private readonly admin:AdminService,private readonly publication:PublicationService){}
  @Get('context') @RequirePermission('release.review') context(@Req()r:AuthRequest){return this.reviews.context(r.subject,r.permissionSession);}
  @Get('dashboard') @RequirePermission('release.review') dashboard(@Req()r:AuthRequest){return this.reviews.dashboard(r.subject,r.permissionSession);}
  @Get('releases') @RequirePermission('release.review') queue(@Req()r:AuthRequest,@Query()q:unknown){return this.reviews.queue(r.subject,q,r.permissionSession);}
  @Get('releases/:id') @RequirePermission('release.review') detail(@Req()r:AuthRequest,@Param('id')id:string){return this.reviews.detail(r.subject,id);}
  @Post('releases/:id/assign') @HttpCode(200) @RequirePermission('release.review') assign(@Req()r:AuthRequest,@Param('id')id:string,@Body()body:unknown){
    const d=parse(z.strictObject({revision,assigneeId:uuid}),body);return this.reviews.assign(r.subject,parse(uuid,id),d.revision,d.assigneeId);
  }
  @Post('releases/:id/decide') @HttpCode(200) @RequirePermission('release.review') decide(@Req()r:AuthRequest,@Param('id')id:string,@Body()body:unknown){return this.reviews.decide(r.subject,parse(uuid,id),body);}
  @Get('articles/:id/media/:assetId/hero') @RequirePermission('article.manage')
  async articleImage(@Req()r:AuthRequest,@Param('id')id:string,@Param('assetId')assetId:string,@Res()res:ServerResponse){
    const file=await this.reviews.file(r.subject,parse(uuid,id),null,parse(uuid,assetId),'hero');
    res.writeHead(200,{'Content-Type':file.mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"});res.end(file.bytes);
  }
  @Get('releases/:id/versions/:versionId/media/:assetId/:variant') @RequirePermission('release.review') async media(@Req()r:AuthRequest,@Param('id')id:string,@Param('versionId')versionId:string,@Param('assetId')assetId:string,@Param('variant')variant:string,@Res()res:ServerResponse){
    const file=await this.reviews.file(r.subject,parse(uuid,id),parse(uuid,versionId),parse(uuid,assetId),variant);
    res.writeHead(200,{'Content-Type':file.mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"});res.end(file.bytes);
  }
  @Post('releases/:id/publish') @HttpCode(200) @RequirePermission('release.publish') publish(@Req()r:AuthRequest,@Param('id')id:string,@Body()body:unknown){const d=parse(z.strictObject({revision}),body);return this.publication.schedule(r.subject,parse(uuid,id),d.revision);}
  @Post('releases/:id/schedule') @HttpCode(200) @RequirePermission('release.schedule') schedule(@Req()r:AuthRequest,@Param('id')id:string,@Body()body:unknown){const d=parse(z.strictObject({revision,at:z.string().max(40),timezone:z.string().min(1).max(100)}),body);return this.publication.schedule(r.subject,parse(uuid,id),d.revision,d.at,d.timezone);}
  @Post('releases/:id/cancel') @HttpCode(200) @RequirePermission('release.cancel') cancel(@Req()r:AuthRequest,@Param('id')id:string,@Body()body:unknown){const d=parse(z.strictObject({revision}),body);return this.publication.cancel(r.subject,parse(uuid,id),d.revision);}
  @Post('releases/:id/withdraw') @HttpCode(200) @RequirePermission('release.withdraw') withdraw(@Req()r:AuthRequest,@Param('id')id:string,@Body()body:unknown){const d=parse(z.strictObject({revision,reason}),body);return this.publication.withdraw(r.subject,parse(uuid,id),d.revision,d.reason);}
  @Patch('releases/:id/feature') @RequirePermission('release.feature') feature(@Req()r:AuthRequest,@Param('id')id:string,@Body()body:unknown){return this.admin.feature(r.subject,parse(uuid,id),parse(featureInput,body));}
  @Get('pages/:key') @RequirePermission('content.manage') copy(@Req()r:AuthRequest,@Param('key')key:string){return this.admin.copy(r.subject,key);}
  @Patch('pages/:key') @RequirePermission('content.manage') saveCopy(@Req()r:AuthRequest,@Param('key')key:string,@Body()body:unknown){return this.admin.copy(r.subject,key,body,true);}
  @Get('packages') @RequirePermission('packages.manage') catalog(@Req()r:AuthRequest){return this.admin.packages(r.subject);}
  @Patch('packages') @RequirePermission('packages.manage') plans(@Req()r:AuthRequest,@Body()body:unknown){return this.admin.packages(r.subject,body,true);}
  @Get('curation') @RequirePermission('release.feature') curation(@Req()r:AuthRequest){return this.admin.curation(r.subject);}
  @Patch('curation') @RequirePermission('release.feature') sections(@Req()r:AuthRequest,@Body()body:unknown){return this.admin.sections(r.subject,parse(homeInput,body).sections);}
  @Get('organisations') @RequirePermission('org.verify') organisations(@Req()r:AuthRequest,@Query()q:unknown){return this.admin.organisations(r.subject,q);}
  @Patch('organisations/:id/newsroom') @RequirePermission('taxonomy.manage') newsroom(@Req()r:AuthRequest,@Param('id')id:string,@Body()body:unknown){const d=parse(z.strictObject({suspended:z.boolean(),reason,description:z.string().trim().max(1000).optional()}),body);return this.admin.newsroom(r.subject,parse(uuid,id),d.suspended,d.reason,d.description);}
  @Get('staff') @RequirePermission('staff.invite') staff(@Req()r:AuthRequest){return this.admin.staff(r.subject);}
  @Get('readers') @RequirePermission('reader.aggregate') readers(@Req()r:AuthRequest){return this.admin.readers(r.subject);}
  @Post('readers/directory') @HttpCode(200) @RequirePermission('reader.aggregate') directory(@Req()r:AuthRequest,@Body()body:unknown){return this.admin.directory(r.subject,body);}
  @Post('readers/:id/resend') @HttpCode(200) @RequirePermission('reader.aggregate') resend(@Req()r:AuthRequest,@Param('id')id:string,@Body()body:unknown){return this.admin.resend(r.subject,parse(uuid,id),parse(z.strictObject({reason}),body).reason);}
  @Post('readers/lookup') @HttpCode(200) @RequirePermission('reader.aggregate') lookup(@Req()r:AuthRequest,@Body()body:unknown){return this.admin.lookup(r.subject,body);}
  @Post('readers/export') @HttpCode(200) @RequirePermission('reader.aggregate') export(@Req()r:AuthRequest,@Body()body:unknown){return this.admin.lookup(r.subject,body,true);}
  @Patch('readers/:id/status') @RequirePermission('reader.aggregate') status(@Req()r:AuthRequest,@Param('id')id:string,@Body()body:unknown){const d=parse(z.strictObject({status:z.enum(['active','suspended']),reason}),body);return this.admin.status(r.subject,parse(uuid,id),d.status,d.reason);}
  @Get('audit') @RequirePermission('audit.read') audit(@Req()r:AuthRequest,@Query()q:unknown){return this.admin.audit(r.subject,q);}
  @Get('reports') @RequirePermission('reports.read') reports(@Req()r:AuthRequest,@Query()q:unknown){return this.admin.reports(r.subject,q);}
  @Post('subscribers') @HttpCode(200) @RequirePermission('subscribers.manage') audience(@Req()r:AuthRequest,@Body()b:unknown){return this.admin.audience(r.subject,'subscribers',b);}
  @Post('subscribers/unsubscribe') @HttpCode(200) @RequirePermission('subscribers.manage') remove(@Req()r:AuthRequest,@Body()b:unknown){return this.admin.audience(r.subject,'unsubscribe',b);}
  @Post('inbox') @HttpCode(200) @RequirePermission('inbox.manage') mail(@Req()r:AuthRequest,@Body()b:unknown){return this.admin.audience(r.subject,'inbox',b);}
  @Get('taxonomy') @RequirePermission('taxonomy.manage') taxonomy(@Req()r:AuthRequest){return this.admin.taxonomy(r.subject);}
  @Post('taxonomy') @HttpCode(200) @RequirePermission('taxonomy.manage') taxonomyWrite(@Req()r:AuthRequest,@Body()body:unknown){return this.admin.taxonomyWrite(r.subject,body);}
  @Patch('taxonomy') @RequirePermission('taxonomy.manage') taxonomyAction(@Req()r:AuthRequest,@Body()body:unknown){return this.admin.taxonomyAction(r.subject,body);}
  @Delete('taxonomy/:kind/:id') @HttpCode(200) @RequirePermission('taxonomy.manage') taxonomyDelete(@Req()r:AuthRequest,@Param('kind')kind:string,@Param('id')id:string){return this.admin.taxonomyDelete(r.subject,kind,parse(uuid,id));}
  @Get('guidelines') @RequirePermission('content.manage') guidelines(@Req()r:AuthRequest){return this.admin.guidelines(r.subject);}
  @Patch('guidelines') @RequirePermission('content.manage') guidelinesWrite(@Req()r:AuthRequest,@Body()body:unknown){return this.admin.guidelinesWrite(r.subject,body);}
}
