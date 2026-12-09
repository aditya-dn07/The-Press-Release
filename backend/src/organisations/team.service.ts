import { BadRequestException, ConflictException, HttpException, Injectable, NotFoundException } from '@nestjs/common';
import { createHmac, randomBytes } from 'node:crypto';
import type { Subject } from '../auth/identity.service.js';
import { AuthSettings } from '../auth/settings.js';
import { PermissionService } from '../permissions/permission.service.js';
import { PrismaService } from '../prisma.service.js';
import { MailPort } from '../auth/mail.js';

// Proposed technical abuse budget; not an approved business policy.
export const INVITATION_RATE = { maximum: 20, windowMs: 60 * 60_000 } as const;

// Same purpose-separated keyed-digest design as 2.2a. No raw token is persisted.
export function invitationDigest(secret: string, token: string) {
  return createHmac('sha256', secret).update('contributor_invite:' + token).digest('hex');
}

@Injectable()
export class TeamService {
  constructor(private readonly db: PrismaService, private readonly permissions: PermissionService,
    private readonly settings: AuthSettings, private readonly mail: MailPort) {}

  async issue(subject: Subject, organisationId: string, email: string) {
    const raw = randomBytes(32).toString('base64url');
    await this.db.$transaction(async tx => {
      await this.permissions.lockActor(tx, subject);
      await tx.$queryRaw`SELECT id FROM organisation WHERE id = ${organisationId}::uuid FOR UPDATE`;
      await this.permissions.organisation(subject, organisationId, 'org.invite', tx);
      const now = new Date();
      const bucket = await tx.invitationRate.findUnique({ where: { organisationId } });
      const fresh = !bucket || +now - +bucket.windowStartedAt >= INVITATION_RATE.windowMs;
      if (!fresh && bucket.count >= INVITATION_RATE.maximum) throw new HttpException('Rate limited', 429);
      await tx.invitationRate.upsert({ where: { organisationId },
        create: { organisationId, windowStartedAt: now, count: 1 },
        update: fresh ? { windowStartedAt: now, count: 1 } : { count: { increment: 1 } } });
      const previous = await tx.organisationInvitation.findFirst({ where: { organisationId, email } });
      await tx.organisationInvitation.updateMany({ where: { organisationId, email, consumedAt: null, revokedAt: null },
        data: { revokedAt: now } });
      const invitation = await tx.organisationInvitation.create({ data: { organisationId, email, invitedBy: subject.userId,
        digest: invitationDigest(this.settings.values.AUTH_SECRET, raw),
        expiresAt: new Date(+now + this.settings.values.INVITATION_TTL_SECONDS * 1000) } });
      await tx.auditEvent.create({ data: { action: previous ? 'organisation_invitation_reissued' : 'organisation_invitation_issued',
        actor: subject.userId, object: invitation.id, organisationId } });
    });
    // Proposed frontend route, no page built here. Fragment keeps token out of URL query logs.
    this.mail.send({ to: email, purpose: 'contributor_invite',
      url: process.env.FRONTEND_URL + '/organisations/' + organisationId + '/invitations/accept#' + raw });
    // Never query account existence or return membership/account information.
  }

  async invitations(subject: Subject, organisationId: string) {
    return this.db.$transaction(async tx => {
      await this.permissions.lockActor(tx, subject);
      await this.permissions.organisation(subject, organisationId, 'org.invite', tx);
      return tx.organisationInvitation.findMany({ where: { organisationId }, take: 100,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: { id: true, email: true, createdAt: true, expiresAt: true, consumedAt: true, revokedAt: true } });
    });
  }

  revokeInvitation(subject: Subject, organisationId: string, invitationId: string) {
    return this.db.$transaction(async tx => {
      await this.permissions.lockActor(tx, subject);
      await tx.$queryRaw`SELECT id FROM organisation WHERE id = ${organisationId}::uuid FOR UPDATE`;
      await this.permissions.organisation(subject, organisationId, 'org.invite', tx);
      const changed = await tx.organisationInvitation.updateMany({ where: { id: invitationId, organisationId,
        consumedAt: null, revokedAt: null }, data: { revokedAt: new Date() } });
      if (changed.count !== 1) throw new NotFoundException();
      await tx.auditEvent.create({ data: { action: 'organisation_invitation_revoked', actor: subject.userId,
        object: invitationId, organisationId } });
    });
  }

  accept(subject: Subject, organisationId: string, token: string) {
    return this.db.$transaction(async tx => {
      const session = await this.permissions.lockActor(tx, subject);
      await tx.$queryRaw`SELECT id FROM organisation WHERE id = ${organisationId}::uuid FOR UPDATE`;
      const invitation = await tx.organisationInvitation.findFirst({ where: {
        organisationId, digest: invitationDigest(this.settings.values.AUTH_SECRET, token), email: session.user.email,
        purpose: 'contributor_invite', consumedAt: null, revokedAt: null, expiresAt: { gt: new Date() },
      } });
      if (!invitation) throw new BadRequestException();
      const inviter = await tx.organisationMembership.findFirst({ where: { organisationId,
        userId: invitation.invitedBy, role: 'client_owner', revokedAt: null,
        user: { status: 'active', emailVerifiedAt: { not: null } } } });
      if (!inviter) throw new BadRequestException();
      const prior = await tx.organisationMembership.findUnique({ where: { organisationId_userId: { organisationId, userId: subject.userId } } });
      // An invitation cannot demote an Owner or overwrite an active membership.
      if (prior && (prior.role === 'client_owner' || !prior.revokedAt)) throw new BadRequestException();
      const consumed = await tx.$executeRaw`UPDATE organisation_invitation SET "consumedAt" = clock_timestamp()
        WHERE id = ${invitation.id}::uuid AND "organisationId" = ${organisationId}::uuid
          AND purpose = 'contributor_invite' AND email = ${session.user.email}
          AND "consumedAt" IS NULL AND "revokedAt" IS NULL AND "expiresAt" > clock_timestamp()`;
      if (consumed !== 1) throw new BadRequestException();
      await tx.organisationMembership.upsert({
        where: { organisationId_userId: { organisationId, userId: subject.userId } },
        create: { organisationId, userId: subject.userId, role: 'client_contributor' },
        update: { revokedAt: null, canSubmit: false },
      });
      await tx.auditEvent.create({ data: { action: 'organisation_invitation_accepted', actor: subject.userId, object: invitation.id, organisationId } });
    });
  }

  change(subject: Subject, organisationId: string, userId: string, canSubmit?: boolean) {
    return this.db.$transaction(async tx => {
      await this.permissions.lockActor(tx, subject);
      // Serialise all membership writers, then recheck the acting Owner.
      await tx.$queryRaw`SELECT id FROM organisation WHERE id = ${organisationId}::uuid FOR UPDATE`;
      await this.permissions.organisation(subject, organisationId,
        canSubmit === undefined ? 'org.invite' : 'membership.submitGrant', tx);
      const target = await tx.organisationMembership.findFirst({ where: { organisationId, userId, revokedAt: null } });
      if (!target) throw new NotFoundException();
      if (canSubmit !== undefined && target.role !== 'client_contributor') throw new ConflictException();
      if (canSubmit === undefined && target.role === 'client_owner' &&
          await tx.organisationMembership.count({ where: { organisationId, role: 'client_owner', revokedAt: null } }) <= 1) {
        throw new ConflictException();
      }
      await tx.organisationMembership.update({ where: { organisationId_userId: { organisationId, userId } },
        data: canSubmit === undefined ? { revokedAt: new Date(), canSubmit: false } : { canSubmit } });
      await tx.auditEvent.create({ data: { action: canSubmit === undefined ? 'organisation_member_revoked' :
        canSubmit ? 'organisation_submit_granted' : 'organisation_submit_revoked', actor: subject.userId, object: target.userId, organisationId } });
    });
  }
}
