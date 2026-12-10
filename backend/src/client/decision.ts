import { ConflictException } from "@nestjs/common";
import type {
  Prisma,
  OrganisationVerification,
} from "../generated/prisma/client.js";
import { ClientNotifications } from "./notifications.service.js";
export async function decideOrganisation(
  tx: Prisma.TransactionClient,
  notifications: ClientNotifications,
  organisationId: string,
  status: OrganisationVerification,
  note: string,
  actor: string,
  reason?: string,
  operator?: string,
) {
  await tx.$queryRaw`SELECT id FROM organisation WHERE id=${organisationId}::uuid FOR UPDATE`;
  const org = await tx.organisation.findUniqueOrThrow({
    where: { id: organisationId },
  });
  if (
    org.verificationStatus === status ||
    (["verified", "denied"].includes(status) &&
      org.verificationStatus !== "pending_verification")
  )
    throw new ConflictException();
  const decision = await tx.organisationVerificationDecision.create({
    data: {
      organisationId,
      reviewerId: actor,
      previousStatus: org.verificationStatus,
      status,
      evidenceNote: note,
      rejectionReason: status === "denied" ? reason : null,
    },
  });
  const result = await tx.organisation.update({
    where: { id: organisationId },
    data: {
      verificationStatus: status,
      rejectionReason: status === "denied" ? reason : null,
      verificationBy: actor,
      verificationAt: decision.decidedAt,
      verificationNote: note,
    },
    select: { id: true, name: true, verificationStatus: true },
  });
  await tx.auditEvent.create({
    data: {
      action:
        status === "verified"
          ? "organisation_verification_approved"
          : status === "denied"
            ? "organisation_verification_rejected"
            : "organisation_verification_changed",
      actor,
      operator: operator ?? null,
      object: organisationId,
      organisationId,
      oldValues: { status: org.verificationStatus },
      newValues: { status, decisionId: decision.id },
    },
  });
  if (["verified", "denied", "suspended"].includes(status))
    await notifications.queue(
      tx,
      organisationId,
      ("verification_" + status) as
        | "verification_verified"
        | "verification_denied"
        | "verification_suspended",
    );
  return result;
}
