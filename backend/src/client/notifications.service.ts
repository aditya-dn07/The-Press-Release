import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma.service.js";
import type { Prisma } from "../generated/prisma/client.js";
import { MailPort } from "../auth/mail.js";
const templates = {
  publication_blocked: "Publication requires review",
  release_changes_requested: "Changes requested",
  release_approved: "Release approved",
  release_rejected: "Release rejected",
  release_scheduled: "Release scheduled",
  release_published: "Release published — report ready",
  release_withdrawn: "Release withdrawn",
  release_submitted: "Release submitted",
  release_recalled: "Release recalled",
  release_resubmitted: "Release resubmitted",
  verification_requested: "Verification requested",
  verification_verified: "Organisation verified",
  verification_denied: "Verification rejected",
  verification_suspended: "Organisation suspended",
  member_invited: "Contributor invited",
  member_joined: "Contributor joined",
  member_removed: "Contributor removed",
  member_left: "Contributor left",
};
export type ClientEvent = keyof typeof templates;
export function escapeMail(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
@Injectable()
export class ClientNotifications {
  constructor(
    private readonly db: PrismaService,
    private readonly mail: MailPort,
  ) {}
  async queue(
    tx: Prisma.TransactionClient,
    organisationId: string,
    event: ClientEvent,
    detail?: string,
    releaseId?: string,
  ) {
    const org = await tx.organisation.findUniqueOrThrow({
      where: { id: organisationId },
      select: { name: true },
    });
    const owners = await tx.organisationMembership.findMany({
      where: { organisationId, role: "client_owner", revokedAt: null },
      select: { userId: true },
    });
    await tx.notification.createMany({
      data: owners.map((o) => ({
        recipientId: o.userId,
        organisationId,
        event,
        releaseId,
        channel: "in_app_email",
        template: templates[event] + " · " + org.name + (detail ? " · " + detail : ""),
        state: "pending",
      })),
    });
  }
  async flush(organisationId: string) {
    try {
      // Business transactions have committed before this method is called.
      const pending = await this.db.notification.findMany({
        where: { organisationId, attempts: { lt: 5 }, OR: [
          {state:'pending'}, {state:'failed',retryAt:{lte:new Date()}}, {state:'sending',leaseUntil:{lte:new Date()}},
        ] },
        include: { recipient: { select: { email: true } } },
      });
      for (const row of pending) {
        try {
          const claim = await this.db.notification.updateMany({
            where: { id: row.id, state: row.state, attempts:row.attempts },
            data: { state: "sending", attempts: { increment: 1 },leaseUntil:new Date(Date.now()+300000) },
          });
          if (!claim.count) continue;
          await this.mail.send({
            to: row.recipient.email,
            purpose: "client_notification",
            subject: "The Press Release account notification",
            html: "<p>" + escapeMail(row.template) + "</p>",
          });
          await this.db.notification.update({
            where: { id: row.id },
            data: { state: "sent", sentAt: new Date(),leaseUntil:null,retryAt:null },
          });
        } catch {
          // A failed adapter or send-state update cannot roll back the committed action.
          await this.db.notification
            .updateMany({ where: { id: row.id,state:'sending' }, data: { state: "failed",leaseUntil:null,retryAt:new Date(Date.now()+60000*Math.pow(2,row.attempts)) } })
            .catch(() => undefined);
        }
      }
    } catch {
      /* Persisted pending notifications remain available to the operator. */
    }
  }
}
