import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { createHmac } from 'node:crypto';
import type { Subject } from '../auth/identity.service.js';
import { AuthSettings } from '../auth/settings.js';
import { PermissionService } from '../permissions/permission.service.js';
import { PrismaService } from '../prisma.service.js';

// Same purpose-separated keyed-digest design as 2.2a. No raw token is persisted.
export function invitationDigest(secret: string, token: string) {
  return createHmac('sha256', secret).update('contributor_invite:' + token).digest('hex');
}

@Injectable()
export class TeamService {
  constructor(private readonly db: PrismaService, private readonly permissions: PermissionService,
    private readonly settings: AuthSettings) {}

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
