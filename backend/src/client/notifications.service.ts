import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma.service.js";
import type { Prisma } from "../generated/prisma/client.js";
import { MailPort } from "../auth/mail.js";
const templates = {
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
        where: { organisationId, state: "pending" },
        include: { recipient: { select: { email: true } } },
      });
      for (const row of pending) {
        try {
          const claim = await this.db.notification.updateMany({
            where: { id: row.id, state: "pending" },
            data: { state: "sending", attempts: { increment: 1 } },
          });
          if (!claim.count) continue;
          this.mail.send({
            to: row.recipient.email,
            purpose: "client_notification",
            subject: "The Press Release account notification",
            html: "<p>" + escapeMail(row.template) + "</p>",
          });
          await this.db.notification.update({
            where: { id: row.id },
            data: { state: "sent", sentAt: new Date() },
          });
        } catch {
          // A failed adapter or send-state update cannot roll back the committed action.
          await this.db.notification
            .updateMany({ where: { id: row.id }, data: { state: "failed" } })
            .catch(() => undefined);
        }
      }
    } catch {
      /* Persisted pending notifications remain available to the operator. */
    }
  }
}
