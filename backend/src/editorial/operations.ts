import {ConflictException,ForbiddenException,NotFoundException} from '@nestjs/common';
import {z} from 'zod';
import {readdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {Prisma} from '../generated/prisma/client.js';
import {outboxDirectory} from '../auth/local-outbox.js';
import {CONSENT_VERSION} from '../reader/consent.js';
import {parse,reason,uuid} from './contracts.js';

type Tx=Prisma.TransactionClient;
const dates={from:z.iso.date().optional(),to:z.iso.date().optional()};
const page=z.coerce.number().int().min(1).max(100000).default(1);
const dateOrder=(q:{from?:string;to?:string})=>!q.from||!q.to||q.from<=q.to;
export const auditQuery=z.strictObject({...dates,page,actor:uuid.optional(),object:uuid.optional(),
  action:z.string().regex(/^[a-zA-Z0-9_.-]{1,100}$/).optional()}).refine(dateOrder);
const reportsQuery=z.strictObject({...dates,period:z.enum(['day','month','year']).default('month')}).refine(dateOrder);
export const audienceQuery=z.strictObject({reason,page,q:z.string().trim().max(120).default(''),export:z.boolean().default(false)});
const unsub=z.strictObject({id:uuid,reason});
export const mailQuery=z.strictObject({page,reason,change:z.strictObject({id:uuid,status:z.enum(['new','replied','closed'])}).optional()});

export async function reports(tx:Tx,input:unknown){
  const {period,from,to}=parse(reportsQuery,input);
  const periodRange=Prisma.sql`(${from??null}::date IS NULL OR stamp>=${from??null}::date)
    AND (${to??null}::date IS NULL OR stamp<${to??null}::date+1)`;
  // Receipts preserve publication-time labels, even after a merge or withdrawal.
  const rows=await tx.$queryRaw<{kind:string;label:string;count:number}[]>`
    WITH receipts AS (
      SELECT t.categories,t."publishedAt" AT TIME ZONE 'Pacific/Auckland' AS stamp FROM "OwnedReceipt" t
      JOIN "Release" r ON r.id=t."releaseId" JOIN organisation o ON o.id=r."organisationId"
      WHERE NOT r."isDemo" AND NOT o."isDemo"
    ), included AS (SELECT * FROM receipts WHERE ${periodRange}),
    totals AS (
      SELECT 'period' AS kind,date_trunc(${period},stamp)::date::text AS label FROM included
      UNION ALL SELECT 'industry',term->>'name' FROM included CROSS JOIN LATERAL jsonb_array_elements(categories->'industries') term
      UNION ALL SELECT 'location',term->>'name' FROM included CROSS JOIN LATERAL jsonb_array_elements(categories->'locations') term
    )
    SELECT kind,label,count(*)::int AS count FROM totals WHERE label IS NOT NULL GROUP BY kind,label
    ORDER BY kind, count(*) DESC,label`;
  const [timing]=await tx.$queryRaw<{reviews:number;hours:number|null}[]>`
    WITH first_decisions AS (
      SELECT min(d."createdAt") AT TIME ZONE 'Pacific/Auckland' AS stamp,
        extract(epoch FROM min(d."createdAt")-v."submittedAt")/3600 AS hours
      FROM "ReviewRecord" d JOIN "ReleaseVersion" v ON v.id=d."versionId"
      JOIN "Release" r ON r.id=v."releaseId" JOIN organisation o ON o.id=r."organisationId"
      WHERE d.decision IN ('approve','changes','reject') AND NOT r."isDemo" AND NOT o."isDemo"
      GROUP BY v.id
    ) SELECT count(*)::int AS reviews,round(avg(hours),2)::float8 AS hours FROM first_decisions WHERE ${periodRange}`;
  return {period,timing,rows};
}
export async function subscribers(tx:Tx,actor:string,input:unknown){
  const d=parse(audienceQuery,input),take=d.export?1000:30;
  const where:Prisma.AuthUserWhereInput={readerPreference:{newsletterOptIn:true},status:'active',
    emailVerifiedAt:{not:null},email:{contains:d.q,mode:'insensitive'}};
  const total=await tx.authUser.count({where});
  const items=await tx.authUser.findMany({where,orderBy:{id:'asc'},take,skip:take*(d.page-1),select:{
    id:true,email:true,consentEventRows:{where:{purpose:'newsletter'},take:1,orderBy:[{createdAt:'desc'},{id:'desc'}],select:{createdAt:true,granted:true,noticeVersion:true}}}});
  await tx.auditEvent.create({data:{actor,action:d.export?'newsletter_exported':'newsletter_viewed',newValues:{page:d.page,reason:d.reason}}});
  return {page:d.page,pages:Math.ceil(total/take),items:items.flatMap(({id,email,consentEventRows:[event]})=>
    event?.granted?[{id,email,consented:event.createdAt,notice:event.noticeVersion}]:[])};
}
export async function unsubscribe(tx:Tx,actor:string,input:unknown){
  const {id,reason:note}=parse(unsub,input);
  await tx.$queryRaw`SELECT id FROM auth_user WHERE id=${id}::uuid FOR UPDATE`;
  const result=await tx.readerPreference.updateMany({where:{userId:id,newsletterOptIn:true},data:{newsletterOptIn:false}});
  if(!result.count)throw new ConflictException();
  await tx.consentEvent.create({data:{userId:id,source:'staff',purpose:'newsletter',granted:false,noticeVersion:CONSENT_VERSION}});
  await tx.auditEvent.create({data:{actor,object:id,action:'newsletter_unsubscribed',newValues:{reason:note}}});
  return {ok:true};
}

export function localInbox(){
  return process.env.ADMIN_CONTACT_INBOX==='true'&&['development','test'].includes(process.env.NODE_ENV??'')&&process.env.MAIL_TRANSPORT==='local-outbox';
}
const contact=z.strictObject({purpose:z.literal('contact'),createdAt:z.iso.datetime(),name:z.string().max(120),email:z.email(),body:z.string().max(4000),to:z.email()});
export async function inbox(tx:Tx,actor:string,input:unknown){
  const {page,reason:note,change}=parse(mailQuery,input);
  if(!localInbox())throw new ForbiddenException();
  const directory=process.env.TEST_OUTBOX_DIRECTORY||outboxDirectory;
  const files=await readdir(directory,{withFileTypes:true}).catch((e:NodeJS.ErrnoException)=>{
    if(e.code==='ENOENT')return [];
    throw e;
  });
  const messages=[];
  for(const f of files){
    if(!f.isFile()||!/^contact-[a-f0-9-]{36}\.json$/.test(f.name))continue;
    const item=contact.safeParse(JSON.parse(await readFile(join(directory,f.name),'utf8')));
    if(!item.success)continue;
    const {email,body,name,createdAt}=item.data;
    messages.push({id:f.name.slice(8,-5),email,body,name,createdAt});
  }
  if(change){
    if(!messages.some(m=>m.id===change.id))throw new NotFoundException();
    await tx.auditEvent.create({data:{actor,object:change.id,action:'enquiry_status',newValues:{status:change.status}}});
  }
  const selected=messages.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice((page-1)*20,page*20);
  const previous=await tx.auditEvent.findMany({where:{action:'enquiry_status',object:{in:selected.map(m=>m.id)}},orderBy:{createdAt:'desc'},distinct:['object'],select:{object:true,newValues:true}});
  await tx.auditEvent.create({data:{actor,action:'inbox_viewed',newValues:{page,reason:note}}});
  return {page,pages:Math.ceil(messages.length/20),items:selected.map(m=>({...m,status:(previous.find(p=>p.object===m.id)?.newValues as {status:string}|undefined)?.status??'new'}))};
}
