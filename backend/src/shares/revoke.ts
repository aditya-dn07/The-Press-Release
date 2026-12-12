import type { Prisma } from "../generated/prisma/client.js";
export async function revokeMemberShares(
  tx: Prisma.TransactionClient,
  organisationId: string,
  userId: string,
  actor: string,
) {
  const links = await tx.$queryRaw<
    { id: string }[]
  >`UPDATE "ReleaseShareLink" SET "revokedAt"=clock_timestamp(),"revokedByUserId"=${actor}::uuid WHERE "organisationId"=${organisationId}::uuid AND "createdByUserId"=${userId}::uuid AND "revokedAt" IS NULL AND "expiresAt">clock_timestamp() RETURNING id`;
  for (const link of links)
    await tx.auditEvent.create({
      data: {
        action: "share_link_member_revoked",
        actor,
        object: link.id,
        organisationId,
        newValues: { scope: "member_removal" },
      },
    });
}
