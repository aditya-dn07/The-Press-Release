import { clientMemberLimit } from "../client/contracts.js";
import { z } from "zod";
import type { Prisma } from "../generated/prisma/client.js";
import { mediaLimits } from "../media/policy.js";
import { limits } from "./format.js";
export const launchPackage = {
  name: "Launch placeholder",
  limits,
  media: mediaLimits,
  price: null,
  creditsConsumed: false,
};
export async function ensureLaunch(
  tx: Prisma.TransactionClient,
  organisationId: string,
) {
  const pkg = await tx.package.upsert({
    where: { code: "launch-placeholder" },
    create: {
      code: "launch-placeholder",
      active: true,
      configuration: {
        name: launchPackage.name,
        ...limits,
        media: mediaLimits,
      },
    },
    update: {},
  });
  if (
    !(await tx.entitlement.findFirst({
      where: { organisationId, packageId: pkg.id },
    }))
  )
    await tx.entitlement.create({
      data: { organisationId, packageId: pkg.id },
    });
  return effectivePlan(tx,organisationId);
}

export const allowances=z.strictObject({
  members:z.number().int().min(1).max(1000),
  storageMb:z.number().int().min(1).max(102400),
  submissions:z.number().int().min(1).max(1000),
});
export const planFields=allowances.extend({
  name:z.string().trim().min(2).max(100),
  priceCents:z.number().int().nonnegative().max(100000000).nullable(),
});
export function planConfig(value:unknown){
  const plan=planFields.safeParse(value);
  return plan.success?plan.data:{name:launchPackage.name,priceCents:null,members:clientMemberLimit(),
    storageMb:mediaLimits.storageBytes/1048576,submissions:limits.submissions};
}
export async function effectivePlan(tx:Prisma.TransactionClient,organisationId:string){
  const now=new Date();
  const entry=await tx.entitlement.findFirst({where:{organisationId,
    AND:[{OR:[{validFrom:null},{validFrom:{lte:now}}]},{OR:[{validUntil:null},{validUntil:{gt:now}}]}]},
    orderBy:[{validFrom:{sort:"desc",nulls:"last"}},{id:"desc"}],include:{package:true}});
  const plan={...planConfig(entry?.package.configuration),...allowances.partial().parse(entry?.overrides??{})};
  return {...launchPackage,name:plan.name,members:plan.members,
    limits:{...limits,submissions:plan.submissions},
    media:{...mediaLimits,storageBytes:plan.storageMb*1048576},
    price:process.env.PUBLIC_PRICING==="true"&&plan.priceCents!==null?plan.priceCents/100:null};
}
