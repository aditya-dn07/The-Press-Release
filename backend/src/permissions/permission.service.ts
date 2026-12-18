import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma.service.js';
import type { Subject } from '../auth/identity.service.js';
import { AuthSettings } from '../auth/settings.js';
import { StepUpRequired, sensitivePermissions } from './fresh-mfa.js';
import { hasRecentMfa, clientAllows, READER_PERMISSIONS, staffAllows, type OrganisationPermission } from './catalogue.js';

type Store = Prisma.TransactionClient;

@Injectable()
export class PermissionService {
  constructor(private readonly db: PrismaService, private readonly config: AuthSettings) {}

  environmentAdminPasswordOnly(email: string, roles: { role: string; grantedAt: Date }[], signedInAt: Date) {
    const settings = this.config.values;
    return settings.ADMIN_ENV_ENABLED === 'true' && settings.ADMIN_REQUIRE_MFA === 'false' &&
      email === (this.config.ownerLogin?.account ?? settings.ADMIN_EMAIL?.trim().toLowerCase()) &&
      roles.some(role => role.role === 'administrator' && role.grantedAt <= signedInAt);
  }

  staffLoginEmail(email: string) {
    const owner = this.config.ownerLogin;
    return owner?.account === email ? owner.login : email;
  }

  async load(subject: Subject, db: Store = this.db) {
    const session = await db.authSession.findFirst({
      where: { id: subject.sessionId, userId: subject.userId, expiresAt: { gt: new Date() },
        user: { status: 'active', emailVerifiedAt: { not: null } } },
      include: { user: { include: { memberships: { where: { revokedAt: null } },
        staffAssignments: { where: { revokedAt: null } } } } },
    });
    if (!session) throw new UnauthorizedException();
    return { ...session, passwordOnlyAdmin: !session.restricted &&
      this.environmentAdminPasswordOnly(session.user.email, session.user.staffAssignments, session.createdAt) };
  }

  async lockActor(tx: Store, subject: Subject) {
    await tx.$queryRaw`SELECT id FROM auth_user WHERE id = ${subject.userId}::uuid FOR UPDATE`;
    return this.load(subject, tx);
  }

  isAssured(session: Awaited<ReturnType<PermissionService['load']>>) {
    return !session.restricted && (session.passwordOnlyAdmin || (session.assuranceLevel === 'mfa' && session.mfaVerifiedAt !== null &&
      session.mfaVerifiedAt.getTime() <= Date.now() &&
      session.user.staffAssignments.every(role => role.grantedAt <= session.mfaVerifiedAt!)));
  }

  isRestricted(session: Awaited<ReturnType<PermissionService['load']>>) {
    return session.restricted || (session.user.staffAssignments.length > 0 && !this.isAssured(session));
  }

  requireFresh(session: Awaited<ReturnType<PermissionService['load']>>) {
    // The operator explicitly chose password-only access for this one managed owner.
    // Keep its actual assurance level as password; never manufacture an MFA event.
    if (session.passwordOnlyAdmin) return;
    if (!this.isAssured(session) || !hasRecentMfa(session.mfaVerifiedAt, new Date(), this.config.values.FRESH_MFA_SECONDS * 1000)) {
      throw new StepUpRequired();
    }
  }

  async require(subject: Subject, permission: string, db: Store = this.db) {
    this.assertAllowed(await this.load(subject, db), permission);
  }

  // Reuse the session just read by this guard. Mutations still recheck under lock.
  assertAllowed(session: Awaited<ReturnType<PermissionService['load']>>, permission: string) {
    if (sensitivePermissions.has(permission) &&
        (permission === 'reader.export' || session.user.staffAssignments.some(a => staffAllows(a.role, permission)))) {
      this.requireFresh(session);
    }
    if (this.isRestricted(session)) throw new ForbiddenException();
    // Personal capabilities come from the Reader identity, never from staff grants.
    if ((READER_PERMISSIONS as readonly string[]).includes(permission) || permission === 'public.read') return;
    const authenticatedAt = session.passwordOnlyAdmin ? session.createdAt : session.mfaVerifiedAt;
    if (this.isAssured(session) && authenticatedAt &&
        session.user.staffAssignments.some(role => role.grantedAt <= authenticatedAt && staffAllows(role.role, permission))) return;
    throw new ForbiddenException();
  }

  async organisation(subject: Subject, organisationId: string, permission: OrganisationPermission, db: Store = this.db) {
    const session = await this.load(subject, db);
    if (this.isRestricted(session)) throw new ForbiddenException();
    const membership = session.user.memberships.find(m => m.organisationId === organisationId);
    if (!membership) throw new NotFoundException();
    const org=await db.organisation.findUnique({where:{id:organisationId},select:{verificationStatus:true}});
    if(org?.verificationStatus==='suspended')throw new ForbiddenException();
    if (!clientAllows(membership.role, permission, membership.canSubmit)) throw new ForbiddenException();
    // The same tenant predicate is usable for every future client-owned row.
    return { organisationId, membership };
  }
}
