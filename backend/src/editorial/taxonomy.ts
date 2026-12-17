import {plainTextOnly} from "../releases/format.js";
import {richInput} from '../releases/rich-input.js';
import {extract} from '../releases/format.js';
import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { Prisma } from '../generated/prisma/client.js';
import { uuid } from './contracts.js';

export const kinds=z.enum(['industry','region','city','topic','tag']);
type Kind=z.infer<typeof kinds>;
type Tx=Prisma.TransactionClient;
const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(120);
export const termInput=z.strictObject({
  kind:kinds,id:uuid.optional(),name:z.string().trim().min(1).max(120),slug,regionId:uuid.optional(),
  descriptionRich:richInput("light",1000).optional(),description:z.string().trim().max(1000).refine(plainTextOnly).optional(),seoTitle:z.string().trim().max(70).optional(),
  seoDescription:z.string().trim().max(170).optional(),sortOrder:z.number().int().min(0).max(1000000).optional(),
  icon:z.enum(['','building','book','location','layers','file','grid','archive']).optional(),
  active:z.boolean().optional(),
}).refine(d=>d.kind==='city'||!d.regionId);
export const operation=z.discriminatedUnion('action',[
  z.strictObject({kind:kinds,id:uuid,action:z.literal('merge'),target:uuid}),
  z.strictObject({kind:kinds,id:uuid,action:z.enum(['up','down'])}),
]);
export const slugEditing=()=>process.env.TAXONOMY_SLUG_EDITS==='true';
const sql=Prisma.sql;
const models={industry:'Industry',region:'Region',city:'City',topic:'Topic',tag:'Tag'};
type Term={id:string;slug:string;name:string;regionId?:string;mergedInto:string|null;active:boolean;sortOrder:number;count:number};

// SQL identifiers come exclusively from the closed model map.
const identifier=(name:string)=>Prisma.raw('"'+name+'"');
function tables(kind:Kind){
  return {table:identifier(models[kind]),join:identifier('Release'+models[kind]),column:identifier(kind+'Id')};
}
export async function terms(tx:Tx,kind:Kind,lock=false){
  const {table,join,column}=tables(kind);
  return tx.$queryRaw<Term[]>(sql`SELECT t.*,(SELECT count(*)::int FROM ${join} j WHERE j.${column}=t.id) AS count
    FROM ${table} t WHERE ${kind==='region'?sql`t.country='NZ'`:kind==='city'?sql`t."regionId" IN (SELECT id FROM "Region" WHERE country='NZ')`:sql`true`}
    ORDER BY t."sortOrder",t.name,t.id ${lock?sql`FOR UPDATE`:Prisma.empty}`);
}
export async function lockTerms(tx:Tx){
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(58201322)::text`;
}
export async function termPath(tx:Tx,kind:Kind,t:Pick<Term,'slug'|'regionId'>) {
  if(kind==='city'){
    const region=await tx.region.findFirst({where:{id:t.regionId,country:'NZ',mergedInto:null}});
    if(!t.regionId||!region)throw new ConflictException();
    return 'locations/city-'+region.slug+'-'+t.slug;
  }
  return ({industry:'industries',region:'locations',topic:'categories',tag:'tags'})[kind]+'/'+t.slug;
}
async function redirect(tx:Tx,path:string,target:string){
  if(path===target)return;
  await tx.taxonomyAlias.updateMany({where:{target:path},data:{target}});
  await tx.taxonomyAlias.create({data:{path,target}});
}
async function moveSlugs(tx:Tx,kind:Kind,old:string,next:string){
  if(kind==='industry')await tx.organisation.updateMany({where:{industrySlug:old},data:{industrySlug:next}});
  if(kind==='region'){
    await tx.organisation.updateMany({where:{regionSlug:old},data:{regionSlug:next}});
    await tx.readerProfile.updateMany({where:{location:old},data:{location:next}});
  }
  if(kind==='topic')await tx.$executeRaw`UPDATE "ReaderPreference" SET topics=ARRAY(
    SELECT DISTINCT unnest(array_replace(topics,${old},${next}))) WHERE ${old}=ANY(topics)`;
}
async function validatePaths(tx:Tx){
  const conflicts=await tx.$queryRaw<unknown[]>`WITH paths AS (
    SELECT 'locations/'||slug AS path FROM "Region" WHERE country='NZ' AND "mergedInto" IS NULL
    UNION ALL SELECT 'locations/city-'||r.slug||'-'||c.slug FROM "City" c JOIN "Region" r ON r.id=c."regionId" WHERE r.country='NZ' AND c."mergedInto" IS NULL
    UNION ALL SELECT 'industries/'||slug FROM "Industry" WHERE "mergedInto" IS NULL
    UNION ALL SELECT 'categories/'||slug FROM "Topic" WHERE "mergedInto" IS NULL
    UNION ALL SELECT 'tags/'||slug FROM "Tag" WHERE "mergedInto" IS NULL
    UNION ALL SELECT path FROM "TaxonomyAlias")
    SELECT path FROM paths GROUP BY path HAVING count(*)>1 OR length(split_part(path,'/',2))>160 LIMIT 1`;
  if(conflicts.length)throw new ConflictException();
}
export async function saveTerm(tx:Tx,d:z.infer<typeof termInput>){
  await lockTerms(tx);
  const {kind,id,regionId,descriptionRich,...data}=d;
  const fields={...data,...(descriptionRich?{description:extract(descriptionRich),descriptionRich}:
    data.description!==undefined?{descriptionRich:Prisma.DbNull}:{})};
  const old=id?(await terms(tx,kind,true)).find(t=>t.id===id):undefined;
  if(id&&!old)throw new NotFoundException();
  if(old?.mergedInto)throw new ConflictException();
  if(old&&old.slug!==fields.slug&&!slugEditing())throw new ForbiddenException();
  if(kind==='region'&&fields.slug.startsWith('city-'))throw new ConflictException();
  if(kind==='city'&&old&&regionId&&old.regionId!==regionId)throw new ConflictException();
  const parent=regionId??old?.regionId;
  const path=await termPath(tx,kind,{slug:fields.slug,regionId:parent});
  const row=kind==='city'?id?await tx.city.update({where:{id},data:fields}):await tx.city.create({data:{...fields,regionId:parent!}})
    :kind==='region'?id?await tx.region.update({where:{id},data:fields}):await tx.region.create({data:{...fields,country:'NZ'}})
    :kind==='industry'?id?await tx.industry.update({where:{id},data:fields}):await tx.industry.create({data:fields})
    :kind==='topic'?id?await tx.topic.update({where:{id},data:fields}):await tx.topic.create({data:fields})
    :id?await tx.tag.update({where:{id},data:{...fields,managed:true}}):await tx.tag.create({data:{...fields,managed:true}});
  if(old&&old.slug!==row.slug){
    await redirect(tx,await termPath(tx,kind,old),path);
    await moveSlugs(tx,kind,old.slug,row.slug);
    if(kind==='region')for(const city of await tx.city.findMany({where:{regionId:id,mergedInto:null}}))
      await redirect(tx,'locations/city-'+old.slug+'-'+city.slug,'locations/city-'+row.slug+'-'+city.slug);
  }
  await validatePaths(tx);
  return row;
}
export async function operate(tx:Tx,d:z.infer<typeof operation>){
  await lockTerms(tx);
  const {kind,id}=d,{table,join,column}=tables(kind);
  const all=(await terms(tx,kind,true)).filter(t=>!t.mergedInto);
  const i=all.findIndex(t=>t.id===id),source=all[i];
  if(!source)throw new NotFoundException();
  if(d.action!=='merge'){
    const j=i+(d.action==='up'?-1:1);
    if(!all[j])throw new ConflictException();
    [all[i],all[j]]=[all[j],all[i]];
    await tx.$executeRaw(sql`UPDATE ${table} SET "sortOrder"=r.n FROM unnest(ARRAY[${Prisma.join(all.map(t=>t.id))}]::uuid[]) WITH ORDINALITY r(key,n) WHERE id=r.key`);
    return {sortOrder:j+1};
  }
  const target=all.find(t=>t.id===d.target&&t.active);
  if(!target||id===d.target||source.regionId!==target.regionId)throw new ConflictException();
  await redirect(tx,await termPath(tx,kind,source),await termPath(tx,kind,target));
  if(kind==='region'){
    for(const city of await tx.city.findMany({where:{regionId:id,mergedInto:null}}))
      await redirect(tx,'locations/city-'+source.slug+'-'+city.slug,'locations/city-'+target.slug+'-'+city.slug);
    await tx.city.updateMany({where:{regionId:id},data:{regionId:target.id}});
  }
  await tx.$executeRaw(sql`INSERT INTO ${join} ("releaseId","organisationId",${column})
    SELECT "releaseId","organisationId",${target.id}::uuid FROM ${join} WHERE ${column}=${id}::uuid ON CONFLICT DO NOTHING`);
  await tx.$executeRaw(sql`DELETE FROM ${join} WHERE ${column}=${id}::uuid`);
  if(['industry','region','city'].includes(kind)){
    const type=kind==='industry'?'industry':'location';
    await tx.$executeRaw`INSERT INTO "Follow" ("userId","targetType","targetId","createdAt")
      SELECT "userId","targetType",${target.id}::uuid,"createdAt" FROM "Follow"
      WHERE "targetId"=${id}::uuid AND "targetType"::text=${type} ON CONFLICT DO NOTHING`;
    await tx.follow.deleteMany({where:{targetId:id,targetType:type}});
  }
  await moveSlugs(tx,kind,source.slug,target.slug);
  await tx.$executeRaw(sql`UPDATE ${table} SET active=false,"mergedInto"=${target.id}::uuid WHERE id=${id}::uuid`);
  await validatePaths(tx);
  return {target:target.id};
}
