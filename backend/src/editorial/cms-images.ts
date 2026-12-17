import {BadRequestException, ConflictException} from "@nestjs/common";
import {z} from "zod";
import {Prisma} from "../generated/prisma/client.js";
import {mediaLimits} from "../media/policy.js";
import {cmsRef, imageRefs, plainTextOnly, type Rich} from "../releases/format.js";
import {ReleaseError} from "../releases/errors.js";

type Tx=Prisma.TransactionClient;
export const cmsRights = {
  version:"cms-media-v1",
  wording:"I own this image or have permission to use it across this website, and anyone identifiable in it has agreed where required.",
};
const text=(max:number)=>z.string().trim().max(max).refine(plainTextOnly).refine(s=>!/[\p{Cc}]/u.test(s));
export const metadata=z.strictObject({
  altText:text(mediaLimits.alt).refine(s=>s.length>0),
  caption:text(mediaLimits.caption).default(""),
  credit:text(mediaLimits.credit).default(""),
});
export const imageRevisions=z.record(z.string().regex(cmsRef),z.number().int().positive()).optional();
export function checkCapacity(count:number,bytes:number,added:number){
  if(count>=mediaLimits.assets||bytes+added>mediaLimits.storageBytes)
    throw new ReleaseError(409,{code:"library_full",message:"The media library is full. Delete unused images to make space."});
}

type Source={bodyRich?:Rich;groups?:{questions:{answerRich?:Rich}[]}[]};
export function pageRefs(value:Source) {
  const entries=[value.bodyRich,...(value.groups??[]).flatMap(g=>g.questions.map(q=>q.answerRich))];
  const refs=entries.flatMap(entry=>entry?imageRefs(entry):[]);
  if(refs.length>mediaLimits.images)throw new ReleaseError(400,{code:"image_limit",message:"Use up to "+mediaLimits.images+" images across the page and its answers."});
  return [...new Set(refs)];
}

// Called inside the CMS revision transaction, under the same lock as asset edits.
export async function snapshotImages(tx:Tx,key:string,revision:number,value:Source,expected?:Record<string,number>){
  const refs=pageRefs(value);
  if(!refs.length)return;
  const images=await tx.cmsAsset.findMany({where:{publicId:{in:refs},rightsDeclaration:{not:""},rightsVersion:{not:""}},
    select:{id:true,publicId:true,altText:true,credit:true,caption:true,revision:true}});
  if(images.length!==refs.length||images.some(i=>!i.altText.trim()))throw new BadRequestException();
  if(images.some(i=>expected?.[i.publicId]!==i.revision))throw new ConflictException();
  await tx.cmsPlacement.createMany({data:images.map(i=>({key,revision,assetId:i.id,altText:i.altText,caption:i.caption,credit:i.credit}))});
}

export const placementSelection={
  altText:true,caption:true,credit:true,asset:{select:{publicId:true,width:true,height:true}}
} as const;

export function figures(placements:{altText:string;caption:string;credit:string;asset:{publicId:string;width:number;height:number}}[],admin=false){
  if(!placements.length)return {};
  return {images:placements.map(({asset:{publicId,width,height},...copy})=>({...copy,publicId,
    variants:{hero:{width,height,url:(admin?"/api/admin/media/":"/api/public/media/")+publicId+"/hero"}}}))};
}
export async function publicFigures(tx:Tx,key:string,revision:number){
  return figures(await tx.cmsPlacement.findMany({where:{key,revision},select:placementSelection}));
}
