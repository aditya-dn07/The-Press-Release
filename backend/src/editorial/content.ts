import {snapshotImages,publicFigures,imageRevisions,figures,placementSelection} from "./cms-images.js";
import {plainTextOnly} from "../releases/format.js";
import {ConflictException,ForbiddenException,NotFoundException} from '@nestjs/common';
import {z} from 'zod';
import {richInput} from '../releases/rich-input.js';
import {extract} from '../releases/format.js';
import {Prisma} from '../generated/prisma/client.js';
import {parse,revision,uuid} from './contracts.js';
import {planFields,planConfig,allowances} from '../releases/entitlements.js';

type Tx=Prisma.TransactionClient;
export const pageKey=z.enum(['how-it-works','why-us','faqs','terms','privacy','pricing','guidelines','settings']);
const answer=z.strictObject({
  question:z.string().trim().min(1).max(250),answer:z.string().trim().max(2500).refine(plainTextOnly),
  answerRich:richInput("page",2500).optional(),
}).transform(q=>q.answerRich?{...q,answer:extract(q.answerRich)}:q).refine(q=>!!q.answer);
export const pageCopy=z.strictObject({
  bodyRich:richInput("page",30000).optional(),
  title:z.string().trim().min(2).max(150),intro:z.string().trim().max(400),body:z.string().trim().max(30000).refine(plainTextOnly),
  groups:z.array(z.strictObject({name:z.string().trim().min(1).max(100),
    questions:z.array(answer).min(1).max(50)
  })).max(30)
}).transform(v=>v.bodyRich?{...v,body:extract(v.bodyRich)}:v).refine(v=>!!v.body&&JSON.stringify(v).length<=90000);
const asset=z.string().regex(/^\/assets\/[a-zA-Z0-9_/-]+\.(png|webp|jpg|jpeg|ico)$/).max(200);
const link=z.strictObject({label:z.string().trim().min(1).max(60),href:z.string().max(400).refine(value=>{
  if(/^\/(?!\/)[a-zA-Z0-9/_-]*$/.test(value))return true;
  const url=URL.parse(value);
  return !!url&&url.protocol==='https:'&&!url.username&&!url.password;
})});
export const settings=z.strictObject({
  name:z.string().trim().min(2).max(80),logo:asset,favicon:asset,og:asset.or(z.literal('')),
  description:z.string().trim().min(1).max(250),contact:z.email().max(254).or(z.literal('')),
  banner:z.string().trim().max(300),index:z.boolean(),sitemap:z.boolean(),
  social:z.array(link).max(10),footer:z.array(link).max(12)
});
export const canPublish=(key:string)=>!['terms','privacy','pricing'].includes(key)||
  (key==='pricing'?process.env.PUBLIC_PRICING==='true':process.env.CMS_LEGAL_PUBLISH==='true');
function decode(key:string,body:string,rich?:Prisma.JsonValue){
  if(key==='guidelines')return {title:'Editorial Guidelines',intro:'',body,...(rich?{bodyRich:rich}:{}),groups:[]};
  return JSON.parse(body);
}
export async function publicCopy(tx:Tx,key:string){
  if(!canPublish(key))return null;
  const live=await tx.editorialDocument.findUnique({where:{key},select:{body:true,rich:true,revision:true}});
  if(!live)return null;
  const copy=decode(key,live.body,live.rich);
  if(!copy||(!copy.bodyRich&&!copy.groups?.length))return copy;
  return {...copy,...await publicFigures(tx,key,live.revision)};
}
// These public pages already render their built-in layout for a null CMS value.
// A restore is a new revision, with no placements. Never replace a separate draft.
const originalPages=new Set(["how-it-works","why-us","faqs"]);
function canRestoreOriginal(key:string,live?:{body:string},draft?:{body:string}){
  return originalPages.has(key)&&!!live&&live.body!=="null"&&draft?.body===live.body;
}
export async function editCopy(tx:Tx,key:string){
  const draftKey='draft-'+key;
  const docs=await tx.editorialDocument.findMany({where:{key:{in:[key,draftKey]}}});
  const live=docs.find(d=>d.key===key),draft=docs.find(d=>d.key===draftKey);
  const history=await tx.editorialDocumentRevision.findMany({where:{key},take:20,orderBy:{revision:'desc'},include:{placements:{select:placementSelection}}});
  return {revision:draft?.revision??0,published:live?.revision??0,canPublish:canPublish(key),
    canRestoreOriginal:canRestoreOriginal(key,live,draft),usingOriginal:!live||live.body==="null",
    value:draft?decode(draftKey,draft.body):live?decode(key,live.body,live.rich):null,
    history:history.map(r=>({revision:r.revision,date:r.updatedAt,value:decode(key,r.body,r.rich),...figures(r.placements,true)}))};
}
export async function writeCopy(tx:Tx,actor:string,key:string,input:unknown){
  const d=parse(z.union([
    z.strictObject({revision,published:revision,publish:z.boolean(),value:z.unknown(),imageRevisions}),
    z.strictObject({revision,published:revision,publish:z.literal(true),restoreOriginal:z.literal(true)}),
  ]),input);
  if(d.publish&&!canPublish(key))throw new ForbiddenException();
  const restore="restoreOriginal" in d;
  if(restore&&!originalPages.has(key))throw new ForbiddenException();
  const value=restore?null:key==='settings'?parse(settings,d.value):parse(key==='guidelines'?pageCopy.refine(v=>v.body.length>=20&&v.body.length<=20000&&!v.groups.length):pageCopy,d.value);
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(58201320)::text`;
  if(restore){
    const docs=await tx.editorialDocument.findMany({where:{key:{in:[key,'draft-'+key]}}});
    if(!canRestoreOriginal(key,docs.find(row=>row.key===key),docs.find(row=>row.key==='draft-'+key)))throw new ConflictException();
  }
  async function record(k:string,expected:number,body:string){
    const old=await tx.editorialDocument.findUnique({where:{key:k}});
    if((old?.revision??0)!==expected)throw new ConflictException();
    const rich=k==='guidelines'&&value&&'bodyRich' in value?value.bodyRich:undefined;
    const data={key:k,body,rich:rich??Prisma.DbNull,revision:expected+1,updatedBy:actor};
    await tx.editorialDocument.upsert({where:{key:k},create:data,update:data});
    await tx.editorialDocumentRevision.create({data});
    if(!restore&&value&&"groups" in value)await snapshotImages(tx,k,data.revision,value,d.imageRevisions);
  }
  await record('draft-'+key,d.revision,JSON.stringify(value));
  if(d.publish)await record(key,d.published,key==='guidelines'&&value&&'body' in value?value.body:JSON.stringify(value));
  await tx.auditEvent.create({data:{actor,action:restore?'content_original_restored':d.publish?'content_published':'content_drafted',newValues:{key,revision:d.publish?d.published+1:d.revision+1}}});
  return editCopy(tx,key);
}

export async function catalog(tx:Tx){
  const plans=await tx.package.findMany({orderBy:{code:'asc'},include:{_count:{select:{entitlementRows:true}}}});
  return plans.map(p=>({id:p.id,active:p.active,code:p.code,assigned:p._count.entitlementRows,...planConfig(p.configuration)}));
}
export const packageAction=z.discriminatedUnion('action',[
  z.strictObject({action:z.literal('save'),id:uuid.optional(),code:z.string().regex(/^[a-z][a-z0-9-]{1,50}$/),active:z.boolean(),plan:planFields}),
  z.strictObject({action:z.literal('delete'),id:uuid}),
  z.strictObject({action:z.literal('assign'),id:uuid,organisationId:uuid,overrides:allowances.partial()}),
]);
export async function changePlan(tx:Tx,actor:string,d:z.infer<typeof packageAction>){
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(58201324)::text`;
  const old=d.id?await tx.package.findUnique({where:{id:d.id}}):null;
  if(d.id&&!old)throw new NotFoundException();
  let object=d.id;
  if(d.action==='save'){
    if(old&&old.code!==d.code)throw new ConflictException();
    if(!old&&await tx.package.findUnique({where:{code:d.code}}))throw new ConflictException();
    const data={active:d.active,configuration:d.plan,code:d.code};
    object=(old?await tx.package.update({where:{id:old.id},data}):await tx.package.create({data})).id;
  }else if(d.action==='delete'){
    if(old?.code==='launch-placeholder'||await tx.entitlement.count({where:{packageId:d.id}}))throw new ConflictException();
    await tx.package.delete({where:{id:d.id}});
  }else{
    if(!old?.active)throw new ConflictException();
    const organisationId=d.organisationId,now=new Date();
    await tx.$queryRaw`SELECT id FROM organisation WHERE id=${organisationId}::uuid FOR UPDATE`;
    if(!await tx.organisation.findUnique({where:{id:organisationId}}))throw new NotFoundException();
    await tx.entitlement.updateMany({where:{organisationId,validUntil:null},data:{validUntil:now}});
    await tx.entitlement.create({data:{organisationId,packageId:d.id,validFrom:now,overrides:d.overrides}});
  }
  await tx.auditEvent.create({data:{actor,action:'package_'+d.action,object,
    newValues:d.action==='assign'?{organisationId:d.organisationId,overrides:d.overrides}:d.action==='save'?{active:d.active,plan:d.plan}:{}}});
  return catalog(tx);
}
