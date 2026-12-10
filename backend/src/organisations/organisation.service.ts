import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { OrganisationVerification } from '../generated/prisma/client.js';
import type { Subject } from '../auth/identity.service.js';
import { PermissionService } from '../permissions/permission.service.js';
import { PrismaService } from '../prisma.service.js';

const summary = { id: true, name: true, verificationStatus: true } as const;

@Injectable()
export class OrganisationService {
  constructor(private readonly db: PrismaService, private readonly permissions: PermissionService) {}

  create(subject: Subject, name: string, creationKey: string) {
    return this.db.$transaction(async tx => {
      await this.permissions.lockActor(tx, subject);
      await this.permissions.require(subject, 'publisher.activate', tx);
      const prior = await tx.organisation.findUnique({ where: { createdBy_creationKey: { createdBy: subject.userId, creationKey } } });
      if (prior) {
        await this.permissions.organisation(subject, prior.id, 'org.profile', tx);
        if (prior.name !== name) throw new ConflictException();
        return { id: prior.id, name: prior.name, verificationStatus: prior.verificationStatus };
      }
      const organisation = await tx.organisation.create({ data: { name, createdBy: subject.userId, creationKey,
        memberships: { create: { userId: subject.userId, role: 'client_owner' } } }, select: summary });
      await tx.auditEvent.create({ data: { action: 'organisation_created', actor: subject.userId, object: organisation.id, organisationId: organisation.id } });
      return organisation;
    });
  }

  async get(subject: Subject, organisationId: string) {
    return this.db.$transaction(async tx => {
      const scope = await this.permissions.organisation(subject, organisationId, 'org.profile', tx);
      const organisation = await tx.organisation.findFirst({ where: { id: scope.organisationId }, select: summary });
      if (!organisation) throw new NotFoundException();
      return organisation;
    });
  }

  verify(subject: Subject, organisationId: string, status: OrganisationVerification, note: string, reason?: string) {
    return this.db.$transaction(async tx => {
      const session = await this.permissions.lockActor(tx, subject);
      await this.permissions.require(subject, 'org.verify', tx);
      await tx.$queryRaw`SELECT id FROM organisation WHERE id = ${organisationId}::uuid FOR UPDATE`;
      const organisation = await tx.organisation.findUnique({ where: { id: organisationId } });
      if (!organisation) throw new NotFoundException();
      if (organisation.createdBy === subject.userId || session.user.memberships.some(m =>
        m.organisationId === organisationId && m.role === 'client_owner')) throw new ForbiddenException();
      if (organisation.verificationStatus === status || (['verified','denied'].includes(status) &&
          organisation.verificationStatus !== 'pending_verification')) throw new ConflictException();
      const decision = await tx.organisationVerificationDecision.create({ data: {
        organisationId, reviewerId: subject.userId, previousStatus: organisation.verificationStatus,
        status, evidenceNote: note, rejectionReason: status === 'denied' ? reason : null,
      } });
      const result = await tx.organisation.update({ where: { id: organisationId }, data: {
        verificationStatus: status, rejectionReason: status === 'denied' ? reason : null, verificationBy: subject.userId,
        verificationAt: decision.decidedAt, verificationNote: note,
      }, select: summary });
      await tx.auditEvent.create({ data: { action: status === 'verified' ? 'organisation_verification_approved' :
          status === 'denied' ? 'organisation_verification_rejected' : 'organisation_verification_changed',
        oldValues: { status: organisation.verificationStatus }, newValues: { status, decisionId: decision.id },
        actor: subject.userId, object: organisationId, organisationId } });
      return result;
    });
  }
}
