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
    update: {
      configuration: {
        name: launchPackage.name,
        ...limits,
        media: mediaLimits,
      },
    },
  });
  if (
    !(await tx.entitlement.findFirst({
      where: { organisationId, packageId: pkg.id },
    }))
  )
    await tx.entitlement.create({
      data: { organisationId, packageId: pkg.id },
    });
  return launchPackage;
}
