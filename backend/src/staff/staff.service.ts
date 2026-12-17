import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { createHmac, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma.service.js';
import { PermissionService } from '../permissions/permission.service.js';
import { AuthSettings } from '../auth/settings.js';
import { MailPort } from '../auth/mail.js';
import { IdentityService, type Subject } from '../auth/identity.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { StaffRole } from '../permissions/catalogue.js';

type Tx = Prisma.TransactionClient;
type Permission = 'staff.invite' | 'staff.changeRole' | 'staff.status' | 'staff.recovery';

@Injectable()
export class StaffService {
  constructor(private readonly db: PrismaService, private readonly permissions: PermissionService,
    private readonly settings: AuthSettings, private readonly mailbox: MailPort, private readonly identity: IdentityService) {}

  private digest(token: string) {
    return createHmac('sha256', this.settings.values.AUTH_SECRET).update('staff-invite:' + token).digest('hex');
  }

  private async lockAssignments(tx: Tx) {
    // Same table lock and lock order as first-admin bootstrap. Serialises last-admin checks.
    await tx.$executeRaw`LOCK TABLE staff_assignment IN SHARE ROW EXCLUSIVE MODE`;
  }

  private async authorise(tx: Tx, subject: Subject, action: Permission) {
    await this.lockAssignments(tx);
    await this.permissions.lockActor(tx, subject);
    await this.permissions.require(subject, action, tx);
  }

  private async target(tx: Tx, id: string) {
    await tx.$queryRaw`SELECT id FROM auth_user WHERE id = ${id}::uuid FOR UPDATE`;
    const user = await tx.authUser.findUnique({ where: { id }, include: { staffAssignments: { where: { revokedAt: null } } } });
    if (!user || !user.staffAssignments.length) throw new NotFoundException();
    return user;
  }

  private activeAdmins(tx: Tx, excluding: string) {
    return tx.staffAssignment.count({ where: { userId: { not: excluding }, role: 'administrator', revokedAt: null,
      user: { status: 'active', emailVerifiedAt: { not: null } } } });
  }

  async invite(subject: Subject, email: string, role: StaffRole) {
    const token = randomBytes(32).toString('base64url');
    await this.db.$transaction(async tx => {
      await this.authorise(tx, subject, 'staff.invite');
      if (email === this.settings.ownerLogin?.login) throw new ConflictException();
      const existing = await tx.authUser.findUnique({ where: { email }, include: { staffAssignments: { where: { revokedAt: null } } } });
      if (existing && (existing.id === subject.userId || existing.staffAssignments.length || existing.status !== 'active')) throw new ConflictException();
      await tx.staffInvitation.updateMany({ where: { email, revokedAt: null, consumedAt: null }, data: { revokedAt: new Date() } });
      const invite = await tx.staffInvitation.create({ data: { email, role, invitedById: subject.userId, digest: this.digest(token),
        expiresAt: new Date(Date.now() + this.settings.values.INVITATION_TTL_SECONDS * 1000) } });
      await tx.auditEvent.create({ data: { action: 'staff_invited', actor: subject.userId, object: invite.id,
        oldValues: { invited: false }, newValues: { invited: true, role } } });
    });
    await this.mailbox.send({ purpose: 'staff_invite', to: email, url: process.env.FRONTEND_URL + '/staff-invite#' + token });
  }

  async accept(subject: Subject, token: string) {
    await this.db.$transaction(async tx => {
      await this.lockAssignments(tx);
      const session = await this.permissions.lockActor(tx, subject);
      const invite = await tx.staffInvitation.findUnique({ where: { digest: this.digest(token) } });
      if (!invite || invite.email === this.settings.ownerLogin?.login || invite.email !== session.user.email || invite.invitedById === subject.userId ||
          invite.consumedAt || invite.revokedAt || invite.expiresAt <= new Date() || session.user.staffAssignments.length) throw new BadRequestException();
      const issuer = await tx.staffAssignment.count({ where: { userId: invite.invitedById, role: 'administrator', revokedAt: null, user: { status: 'active' } } });
      if (!issuer) throw new BadRequestException();
      await tx.staffInvitation.update({ where: { id: invite.id }, data: { consumedAt: new Date() } });
      await this.grant(tx, subject.userId, invite.role, invite.invitedById);
      await this.revokeAccess(tx, subject.userId);
      await tx.auditEvent.create({ data: { actor: invite.invitedById, object: subject.userId, action: 'staff_granted',
        oldValues: { roles: [] }, newValues: { roles: [invite.role], invitationId: invite.id } } });
    });
  }

  private grant(tx: Tx, userId: string, role: string, grantor: string) {
    const data = { revokedAt: null, grantedBy: grantor, grantedAt: new Date() };
    return tx.staffAssignment.upsert({ where: { userId_role: { userId, role } }, update: data, create: { userId, role, ...data } });
  }

  private async revokeAccess(tx: Tx, id: string) {
    await tx.authSession.deleteMany({ where: { userId: id } });
    await tx.authChallenge.deleteMany({ where: { userId: id, consumedAt: null } });
    await tx.staffInvitation.updateMany({ where: { invitedById: id, consumedAt: null, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  async changeRole(subject: Subject, id: string, role: StaffRole | null) {
    await this.db.$transaction(async tx => {
      await this.authorise(tx, subject, 'staff.changeRole');
      if (subject.userId === id) throw new ForbiddenException();
      const user = await this.target(tx, id);
      if (user.status !== 'active') throw new ConflictException();
      const roles = user.staffAssignments.map(a => a.role);
      if (roles.length === 1 && roles[0] === role) return;
      if (roles.includes('administrator') && role !== 'administrator' && !(await this.activeAdmins(tx, id))) throw new ConflictException();
      await tx.staffAssignment.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
      if (role) await this.grant(tx, id, role, subject.userId);
      else await tx.mfaCredential.deleteMany({ where: { userId: id } });
      await this.revokeAccess(tx, id);
      await tx.auditEvent.create({ data: { actor: subject.userId, object: id, action: 'staff_role_changed',
        oldValues: { roles }, newValues: { roles: role ? [role] : [] } } });
    });
  }

  async setStatus(subject: Subject, id: string, status: 'active' | 'suspended') {
    await this.db.$transaction(async tx => {
      await this.authorise(tx, subject, 'staff.status');
      if (id === subject.userId) throw new ForbiddenException();
      const user = await this.target(tx, id);
      if (user.status === status) return;
      if (status === 'suspended' && user.staffAssignments.some(a => a.role === 'administrator') &&
          !(await this.activeAdmins(tx, id))) throw new ConflictException();
      await tx.authUser.update({ where: { id }, data: { status } });
      await this.revokeAccess(tx, id);
      await tx.auditEvent.create({ data: { actor: subject.userId, object: id, action: 'staff_status_changed',
        oldValues: { status: user.status }, newValues: { status } } });
    });
  }

  private async prepareRecovery(tx: Tx, id: string, resetFactor: boolean, actor: string | null, operator?: string, reason?: string) {
    const target = await this.target(tx, id);
    if (target.status !== 'active') throw new ConflictException();
    const factors = await tx.mfaCredential.count({ where: { userId: id } });
    const sessions = await tx.authSession.count({ where: { userId: id } });
    await this.revokeAccess(tx, id);
    if (resetFactor) {
      await tx.mfaCredential.deleteMany({ where: { userId: id } });
      // Prevent the old password holder enrolling a replacement before the recipient redeems the recovery link.
      await this.identity.invalidatePassword(tx, id);
    }
    const token = await this.identity.recoveryChallenge(tx, id);
    await tx.auditEvent.create({ data: { actor, operator, object: id,
      action: operator ? 'last_admin_break_glass' : resetFactor ? 'staff_mfa_reset' : 'staff_password_recovery',
      oldValues: { factors, sessions }, newValues: { factors: resetFactor ? 0 : factors, sessions: 0, reason: reason ?? null } } });
    return { email: target.email, token };
  }

  async recover(subject: Subject, id: string, resetFactor: boolean) {
    const result = await this.db.$transaction(async tx => {
      await this.authorise(tx, subject, 'staff.recovery');
      if (id === subject.userId) throw new ForbiddenException();
      return this.prepareRecovery(tx, id, resetFactor, subject.userId);
    });
    await this.identity.sendRecovery(result.email, result.token);
  }

  async breakGlass(id: string, operator: string, reason: string) {
    const url = URL.parse(process.env.DATABASE_URL ?? '');
    if (!['test','development'].includes(process.env.NODE_ENV ?? '') || !url ||
        !['postgresql:', 'postgres:'].includes(url.protocol) || !['localhost','127.0.0.1','[::1]'].includes(url.hostname) ||
        this.settings.values.MAIL_TRANSPORT !== 'local-outbox') throw new ForbiddenException();
    const result = await this.db.$transaction(async tx => {
      await this.lockAssignments(tx);
      const target = await this.target(tx, id);
      if (!target.staffAssignments.some(a => a.role === 'administrator') || await this.activeAdmins(tx,id)) throw new ForbiddenException();
      return this.prepareRecovery(tx, id, true, null, operator, reason);
    });
    await this.identity.sendRecovery(result.email, result.token);
  }
}
