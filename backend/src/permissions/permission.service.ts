import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma.service.js';
import type { Subject } from '../auth/identity.service.js';
import { clientAllows, READER_PERMISSIONS, staffAllows, type OrganisationPermission } from './catalogue.js';

type Store = Prisma.TransactionClient;

@Injectable()
export class PermissionService {
  constructor(private readonly db: PrismaService) {}

  async load(subject: Subject, db: Store = this.db) {
    const session = await db.authSession.findFirst({
      where: { id: subject.sessionId, userId: subject.userId, expiresAt: { gt: new Date() },
        user: { status: 'active', emailVerifiedAt: { not: null } } },
      include: { user: { include: { memberships: { where: { revokedAt: null } },
        staffAssignments: { where: { revokedAt: null } } } } },
    });
    if (!session) throw new UnauthorizedException();
    return session;
  }

  async lockActor(tx: Store, subject: Subject) {
    await tx.$queryRaw`SELECT id FROM auth_user WHERE id = ${subject.userId}::uuid FOR UPDATE`;
    return this.load(subject, tx);
  }

  async require(subject: Subject, permission: string, db: Store = this.db) {
    const session = await this.load(subject, db);
    // Personal capabilities come from the Reader identity, never from staff grants.
    if ((READER_PERMISSIONS as readonly string[]).includes(permission) || permission === 'public.read') return;
    if (session.mfaVerifiedAt && session.mfaVerifiedAt.getTime() <= Date.now() &&
        session.user.staffAssignments.some(role => role.grantedAt <= session.mfaVerifiedAt! && staffAllows(role.role, permission))) return;
    throw new ForbiddenException();
  }

  async organisation(subject: Subject, organisationId: string, permission: OrganisationPermission, db: Store = this.db) {
    const session = await this.load(subject, db);
    const membership = session.user.memberships.find(m => m.organisationId === organisationId);
    if (!membership) throw new NotFoundException();
    if (!clientAllows(membership.role, permission, membership.canSubmit)) throw new ForbiddenException();
    // The same tenant predicate is usable for every future client-owned row.
    return { organisationId, membership };
  }
}
