import { z } from "zod";
import { BadRequestException } from "@nestjs/common";
import { Prisma } from "../generated/prisma/client.js";
import { cleanRich, extract, imageRefs, type Profile, type Rich } from "./format.js";

export function richInput(profile: Profile, max: number) {
  return z.unknown().transform((value, ctx) => {
    try {
      return cleanRich(value, profile, max);
    } catch {
      ctx.addIssue({code:"custom",message:"Unsupported formatting, invalid link or content too large."});
      return z.NEVER;
    }
  });
}

export async function checkImages(tx:Prisma.TransactionClient, release:{id:string;organisationId:string}, rich:Rich) {
  const refs=imageRefs(rich);
  if(!refs.length)return;
  const attached=await tx.releaseMedia.findMany({
    where:{releaseId:release.id,organisationId:release.organisationId,
      asset:{processed:true,publicId:{in:refs},rightsAcceptedAt:{not:null},rightsDeclaration:{not:""}}},
    select:{altText:true},
  });
  if(attached.length!==refs.length||attached.some(i=>!i.altText.trim()))
    throw new BadRequestException("Choose an uploaded image with saved alt text from this release.");
}

// Never trust a parallel string supplied by the browser for counts or indexing.
export function projected(input:{body?:string;bodyRich?:Rich;boilerplate?:string;boilerplateRich?:Rich}) {
  return {
    ...(input.bodyRich?{body:extract(input.bodyRich),contentFormat:1,bodyRich:input.bodyRich}:
      input.body!==undefined?{contentFormat:0,bodyRich:Prisma.DbNull}:{}),
    ...(input.boilerplateRich?{boilerplate:extract(input.boilerplateRich),boilerplateRich:input.boilerplateRich}:
      input.boilerplate!==undefined?{boilerplateRich:Prisma.DbNull}:{}),
  };
}
