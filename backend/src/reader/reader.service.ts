import { BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import * as argon2 from 'argon2';
import {z} from 'zod';
import { PrismaService } from '../prisma.service.js';
import { Prisma, type FollowTarget } from '../generated/prisma/client.js';
import { PermissionService } from '../permissions/permission.service.js';
import type { Subject } from '../auth/identity.service.js';
import { AuthSettings } from '../auth/settings.js';
import { readConfig } from '../config.js';
import { DiscoveryService } from '../public/discovery.service.js';
import { visibleReleases, cityKey } from '../public/query.js';
import { CONSENT_VERSION, CONSENT_WORDING } from './consent.js';

type Tx = Prisma.TransactionClient;
type Target = {id:string; slug:string; name:string};
const sql=Prisma.sql;
export function readerLimits() {
  const value=(key:string,fallback:number)=>{const n=Number(process.env[key]??fallback);if(!Number.isSafeInteger(n)||n<1||n>10000)throw Error('Invalid '+key);return n;};
  return {saved:value('READER_SAVED_LIMIT',500),follows:value('READER_FOLLOW_LIMIT',100),writes:value('READER_WRITES_PER_MINUTE',60)};
}
@Injectable()
export class ReaderService {
  constructor(private readonly db:PrismaService,private readonly permissions:PermissionService,
    private readonly settings:AuthSettings, private readonly discovery:DiscoveryService) {}
  private readonly limits=readerLimits();
  private get key(){return createHash('sha256').update(this.settings.values.AUTH_SECRET+':reader-reference').digest();}
  private readonly rates=new Map<string,{until:number;n:number}>();
  private visible(){return visibleReleases(readConfig(process.env).showDemo);}
  private reference(id:string) {
    const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',this.key,iv);
    return Buffer.concat([iv,cipher.update(id,'utf8'),cipher.final(),cipher.getAuthTag()]).toString('base64url');
  }
  private decode(ref:string) {
    try {const b=Buffer.from(ref,'base64url'),d=createDecipheriv('aes-256-gcm',this.key,b.subarray(0,12));
      d.setAuthTag(b.subarray(-16));const id=Buffer.concat([d.update(b.subarray(12,-16)),d.final()]).toString();
      if(!/^[0-9a-f-]{36}$/.test(id))throw Error();return id;
    }catch{throw new BadRequestException();}
  }
  private limit(userId:string,kind:string,max:number,window:number){
    const now=Date.now();for(const [k,b] of this.rates)if(b.until<=now)this.rates.delete(k);
    const key=kind+userId,b=this.rates.get(key)??{until:now+window,n:0};this.rates.set(key,b);
    if(++b.n>max)throw new HttpException('Rate limited',429);
  }
  private mutate<T>(s:Subject,fn:(tx:Tx)=>Promise<T>){
    this.limit(s.userId,'write',this.limits.writes,60000);
    return this.db.$transaction(async tx=>{await this.permissions.lockActor(tx,s);return fn(tx);});
  }
  async profile(s:Subject,tx:Tx=this.db){
    const user=await tx.authUser.findUniqueOrThrow({where:{id:s.userId},select:{name:true,email:true,readerProfile:{select:{location:true}}}});
    return {name:user.name,email:user.email,region:user.readerProfile?.location??null};
  }
  updateProfile(s:Subject,name:string,region:string|null){
    return this.mutate(s,async tx=>{
      if(region&&!await tx.region.findUnique({where:{country_slug:{country:'NZ',slug:region},active:true}}))throw new NotFoundException();
      await tx.authUser.update({where:{id:s.userId},data:{name}});
      await tx.readerProfile.upsert({where:{userId:s.userId},create:{userId:s.userId,location:region},update:{location:region}});
      return this.profile(s,tx);
    });
  }
  async options(){
    return {regions:await this.db.region.findMany({where:{country:'NZ',active:true},select:{slug:true,name:true},orderBy:[{sortOrder:'asc'},{name:'asc'}]}),
      topics:await this.db.topic.findMany({where:{active:true},select:{slug:true,name:true},orderBy:[{sortOrder:'asc'},{name:'asc'}]}),
      consentVersion:CONSENT_VERSION,consentWording:CONSENT_WORDING};
  }
  async preferences(s:Subject,tx:Tx=this.db){
    const p=await tx.readerPreference.findUnique({where:{userId:s.userId}});
    return {topics:p?.topics??[],alertFrequency:p?.alertFrequency??'off',newsletterOptIn:p?.newsletterOptIn??false};
  }
  updatePreferences(s:Subject,p:{topics:string[];alertFrequency:string;newsletterOptIn:boolean}){
    return this.mutate(s,async tx=>{
      if(await tx.topic.count({where:{active:true,slug:{in:p.topics}}})!==p.topics.length)throw new NotFoundException();
      const previous=await this.preferences(s,tx);
      await tx.readerPreference.upsert({where:{userId:s.userId},create:{userId:s.userId,...p},update:p});
      if(previous.newsletterOptIn!==p.newsletterOptIn)await tx.consentEvent.create({data:{userId:s.userId,purpose:'newsletter',
        granted:p.newsletterOptIn,noticeVersion:CONSENT_VERSION,source:'settings'}});
      return p;
    });
  }
  async lookup(s:Subject,slugs:string[]){
    const rows=await this.db.$queryRaw<{slug:string}[]>`WITH visible AS (${this.visible()})
      SELECT v.slug FROM visible v JOIN "Bookmark" b ON b."releaseId"=v.id WHERE b."userId"=${s.userId}::uuid AND v.slug=ANY(${slugs}::text[])`;
    return {saved:rows.map(r=>r.slug)};
  }
  save(s:Subject,slug:string){
    return this.mutate(s,async tx=>{
      const [r]=await tx.$queryRaw<{id:string}[]>`WITH visible AS (${this.visible()}) SELECT id FROM visible WHERE slug=${slug}`;
      if(!r)throw new NotFoundException();
      if(await tx.bookmark.findUnique({where:{userId_releaseId:{userId:s.userId,releaseId:r.id}}}))return;
      if(await tx.bookmark.count({where:{userId:s.userId}})>=this.limits.saved)throw new ConflictException();
      await tx.bookmark.create({data:{userId:s.userId,releaseId:r.id}});
    });
  }
  remove(s:Subject,reference:string,opaque=false){
    return this.mutate(s,async tx=>{
      const releaseId=opaque?this.decode(reference):(await tx.release.findUnique({where:{slug:reference},select:{id:true}}))?.id;
      if(releaseId)await tx.bookmark.deleteMany({where:{userId:s.userId,releaseId}});
    });
  }
  async saved(s:Subject,page?:string,tx:Tx=this.db,limit=20){
    let cursor: {stamp:string;id:string}|undefined;
    if(page){try{const parts=z.tuple([z.iso.datetime(),z.uuid()]).parse(JSON.parse(Buffer.from(page,'base64url').toString()));cursor={stamp:parts[0],id:parts[1]};}catch{throw new BadRequestException();}}
    const bound=cursor?sql`AND (b."createdAt",b."releaseId")<(${cursor.stamp}::timestamptz,${cursor.id}::uuid)`:Prisma.empty;
    const rows=await tx.$queryRaw<{releaseId:string;date:Date;stamp:string;slug:string|null;title:string|null;company:string|null}[]>`
      WITH visible AS (${this.visible()}) SELECT b."releaseId",b."createdAt" AS date,
      to_char(b."createdAt" AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS stamp,v.slug,v.title,v.company
      FROM "Bookmark" b LEFT JOIN visible v ON v.id=b."releaseId" WHERE b."userId"=${s.userId}::uuid ${bound}
      ORDER BY b."createdAt" DESC,b."releaseId" DESC LIMIT ${limit+1}`;
    const items=rows.slice(0,limit).map(r=>r.slug?{reference:this.reference(r.releaseId),savedAt:r.date,slug:r.slug,title:r.title,company:r.company}:
      {reference:this.reference(r.releaseId),savedAt:r.date,unavailable:true});
    const last=rows[Math.min(rows.length,limit)-1];
    return {items,next:rows.length>limit?Buffer.from(JSON.stringify([last.stamp,last.releaseId])).toString('base64url'):null};
  }
  private async target(tx:Tx,type:FollowTarget,slug:string):Promise<Target>{
    let rows:Target[];
    if(type==='company')rows=await tx.$queryRaw<Target[]>`SELECT id,slug,name FROM organisation WHERE slug=${slug} AND "newsroomActive" AND NOT "newsroomSuspended" AND "verificationStatus"='verified'
      AND (${readConfig(process.env).showDemo} OR NOT "isDemo")`;
    else if(type==='industry')rows=await tx.industry.findMany({where:{slug,active:true},select:{id:true,slug:true,name:true}});
    else rows=await tx.$queryRaw<Target[]>`SELECT id,slug,name FROM "Region" WHERE active AND country='NZ' AND slug=${slug}
      UNION ALL SELECT c.id,${cityKey},c.name FROM "City" c JOIN "Region" cr ON cr.id=c."regionId" WHERE c.active AND cr.active AND cr.country='NZ' AND ${cityKey}=${slug}`;
    if(!rows.length)throw new NotFoundException();return rows[0];
  }
  follow(s:Subject,type:FollowTarget,slug:string){
    return this.mutate(s,async tx=>{
      const target=await this.target(tx,type,slug),where={userId:s.userId,targetType:type,targetId:target.id};
      // A category cannot disappear between target lookup and follow creation.
      const table=type==='company'?sql`organisation`:type==='industry'?sql`"Industry"`:sql`"Region"`;
      let locked=await tx.$queryRaw<{id:string}[]>`SELECT id FROM ${table} WHERE id=${target.id}::uuid FOR KEY SHARE`;
      if(type==='location'&&!locked.length)locked=await tx.$queryRaw<{id:string}[]>`SELECT id FROM "City" WHERE id=${target.id}::uuid FOR KEY SHARE`;
      if(!locked.length)throw new NotFoundException();
      if(await tx.follow.findUnique({where:{userId_targetType_targetId:where}}))return;
      if(await tx.follow.count({where:{userId:s.userId}})>=this.limits.follows)throw new ConflictException();
      await tx.follow.create({data:where});
    });
  }
  unfollow(s:Subject,type:FollowTarget,slug:string,opaque=false){
    return this.mutate(s,async tx=>{
      let id:string;
      if(opaque)id=this.decode(slug);
      else {try{id=(await this.target(tx,type,slug)).id;}catch(e){if(e instanceof NotFoundException)return;throw e;}}
      await tx.follow.deleteMany({where:{userId:s.userId,targetType:type,targetId:id}});
    });
  }
  async follows(s:Subject,tx:Tx=this.db){
    const rows=await tx.follow.findMany({where:{userId:s.userId},orderBy:{createdAt:'desc'}});
    const items=[];
    for(const r of rows){
      const table=r.targetType==='company'?sql`organisation`:r.targetType==='industry'?sql`"Industry"`:sql`"Region"`;
      let [target]=await tx.$queryRaw<{slug:string}[]>`SELECT slug FROM ${table} WHERE id=${r.targetId}::uuid`;
      if(!target&&r.targetType==='location')[target]=await tx.$queryRaw<{slug:string}[]>`SELECT ${cityKey} AS slug FROM "City" c JOIN "Region" cr ON cr.id=c."regionId" WHERE c.id=${r.targetId}::uuid`;
      try{
        if(!target)throw new NotFoundException();
        const available=await this.target(tx,r.targetType,target.slug);
        items.push({reference:this.reference(r.targetId),type:r.targetType,slug:available.slug,name:available.name});
      }catch(e){if(!(e instanceof NotFoundException))throw e;items.push({reference:this.reference(r.targetId),type:r.targetType,unavailable:true});}
    }
    return {items};
  }
  feed(s:Subject,page?:string){
    return this.discovery.list({page},sql`EXISTS (SELECT 1 FROM "Follow" f WHERE f."userId"=${s.userId}::uuid AND
      ((f."targetType"='company' AND f."targetId"=v."organisationId" AND v."hasNewsroom") OR
       (f."targetType"='industry' AND EXISTS(SELECT 1 FROM "ReleaseIndustry" j WHERE j."releaseId"=v.id AND j."industryId"=f."targetId")) OR
       (f."targetType"='location' AND (EXISTS(SELECT 1 FROM "ReleaseRegion" j WHERE j."releaseId"=v.id AND j."regionId"=f."targetId")
          OR EXISTS(SELECT 1 FROM "ReleaseCity" j JOIN "City" c ON c.id=j."cityId" WHERE j."releaseId"=v.id AND (c.id=f."targetId" OR c."regionId"=f."targetId"))))))
      OR EXISTS(SELECT 1 FROM "ReaderPreference" p JOIN "Topic" t ON t.active AND t.slug=ANY(p.topics)
        JOIN "ReleaseTopic" j ON j."topicId"=t.id WHERE p."userId"=${s.userId}::uuid AND j."releaseId"=v.id)`);
  }
  async counts(s:Subject){
    const [saved]=await this.db.$queryRaw<{n:number}[]>`WITH visible AS (${this.visible()}) SELECT count(*)::int AS n FROM visible v JOIN "Bookmark" b ON b."releaseId"=v.id WHERE b."userId"=${s.userId}::uuid`;
    return {saved:saved.n,followed:(await this.follows(s)).items.filter(r=>!('unavailable'in r)).length};
  }
  private async password(tx:Tx,s:Subject,password:string){
    const credential=await tx.credential.findUnique({where:{userId:s.userId}});
    if(!credential||!await argon2.verify(credential.passwordHash,password))throw new UnauthorizedException();
  }
  export(s:Subject,password:string){
    this.limit(s.userId,'export',3,3600000);
    return this.mutate(s,async tx=>{
      await this.password(tx,s,password);
      const profile=await this.profile(s,tx),saved=await this.saved(s,undefined,tx,this.limits.saved);
      const follows=await this.follows(s,tx),preferences=await this.preferences(s,tx);
      const consent=await tx.consentEvent.findMany({where:{userId:s.userId},select:{purpose:true,granted:true,noticeVersion:true,source:true,createdAt:true}});
      await tx.auditEvent.create({data:{action:'reader_exported',actor:s.userId,object:s.userId}});
      return {profile,saved:saved.items.map(r=>'unavailable'in r?{unavailable:true,savedAt:r.savedAt}:{slug:r.slug,title:r.title,company:r.company,savedAt:r.savedAt}),
        follows:follows.items.map(r=>'unavailable'in r?{unavailable:true,type:r.type}:{type:r.type,slug:r.slug,name:r.name}),preferences,consent};
    });
  }
  delete(s:Subject,password:string){
    return this.mutate(s,async tx=>{
      await this.password(tx,s,password);
      if(await tx.staffAssignment.count({where:{userId:s.userId}})||await tx.organisationMembership.count({where:{userId:s.userId,OR:[{role:'client_owner'},{revokedAt:null}]}}))
        throw new ForbiddenException('Contact support for this account');
      const deleting=await tx.authUser.findUniqueOrThrow({where:{id:s.userId},select:{email:true}});
      const removedAddress=randomBytes(32).toString('hex')+'@deleted.invalid';
      await tx.organisationInvitation.updateMany({where:{email:deleting.email},data:{email:removedAddress,revokedAt:new Date()}});
      await tx.staffInvitation.updateMany({where:{email:deleting.email},data:{email:removedAddress,revokedAt:new Date()}});
      await tx.auditEvent.create({data:{action:'reader_deleted',actor:s.userId,object:s.userId}});
      await tx.authSession.deleteMany({where:{userId:s.userId}});
      await tx.authChallenge.deleteMany({where:{userId:s.userId}});
      // A savepoint preserves the atomic transaction if a historical domain FK requires a tombstone.
      await tx.$executeRawUnsafe('SAVEPOINT reader_removal');
      try{await tx.authUser.delete({where:{id:s.userId}});}
      catch(e){
        if(!(e instanceof Prisma.PrismaClientKnownRequestError)||e.code!=='P2003')throw e;
        await tx.$executeRawUnsafe('ROLLBACK TO SAVEPOINT reader_removal');
        await tx.readerProfile.deleteMany({where:{userId:s.userId}});await tx.bookmark.deleteMany({where:{userId:s.userId}});
        await tx.follow.deleteMany({where:{userId:s.userId}});await tx.readerPreference.deleteMany({where:{userId:s.userId}});
        await tx.consentEvent.deleteMany({where:{userId:s.userId}});await tx.credential.deleteMany({where:{userId:s.userId}});
        await tx.authUser.update({where:{id:s.userId},data:{name:'',email:randomBytes(32).toString('hex')+'@deleted.invalid',status:'suspended',emailVerifiedAt:null}});
      }
    });
  }
  revokeOthers(s:Subject){return this.mutate(s,async tx=>{
    await tx.authSession.deleteMany({where:{userId:s.userId,id:{not:s.sessionId}}});
    await tx.auditEvent.create({data:{action:'reader_other_sessions_revoked',actor:s.userId,object:s.userId}});
  });}
}
