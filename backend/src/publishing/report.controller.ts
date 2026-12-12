import { Body, ConflictException, Controller, Get, HttpCode, NotFoundException, Param, Post, Req } from '@nestjs/common';
import type {AuthRequest} from '../auth/http-security.js';
import {PublicationService} from './publication.service.js';
import {parse,uuid} from '../editorial/contracts.js';
import {reason} from '../editorial/contracts.js';
import {z} from 'zod';
import {PrismaService} from '../prisma.service.js';
import {ClientService} from '../client/client.service.js';
@Controller('client/releases')
export class ReportController {
  constructor(private readonly publication:PublicationService,private readonly db:PrismaService,private readonly clients:ClientService){}
  @Get(':id/report') report(@Req()r:AuthRequest,@Param('id')id:string){return this.publication.receipt(r.subject,parse(uuid,id));}
  @Get(':id/versions/:number') version(@Req()r:AuthRequest,@Param('id')id:string,@Param('number')number:string){
    parse(uuid,id);const n=parse(z.coerce.number().int().positive(),number);
    return this.db.$transaction(async tx=>{const {org}=await this.clients.own(tx,r.subject);const v=await tx.releaseVersion.findFirst({where:{releaseId:id,organisationId:org.id,number:n},select:{number:true,submittedAt:true,snapshot:true}});if(!v)throw new NotFoundException();return v;});
  }
  @Post(':id/respond') @HttpCode(200) respond(@Req()r:AuthRequest,@Param('id')id:string,@Body()body:unknown){
    const d=parse(z.strictObject({comment:reason}),body);parse(uuid,id);this.clients.budget(r.subject.userId);
    return this.db.$transaction(async tx=>{
      const {org}=await this.clients.own(tx,r.subject,true);
      const release=await tx.release.findFirst({where:{id,organisationId:org.id,status:'ChangesRequested'},include:{releaseVersionRows:{take:1,orderBy:{number:'desc'}}}});
      const version=release?.releaseVersionRows[0];if(!release||!version)throw new ConflictException();
      await tx.reviewRecord.create({data:{organisationId:org.id,releaseId:id,versionId:version.id,reviewerId:r.subject.userId,decision:'client_response',comment:d.comment}});
      await tx.auditEvent.create({data:{actor:r.subject.userId,organisationId:org.id,object:id,action:'client_review_response',newValues:{versionId:version.id}}});return {saved:true};
    });
  }
}
