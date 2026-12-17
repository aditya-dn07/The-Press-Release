import { BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import type { Prisma } from '../generated/prisma/client.js';
import { PermissionService } from '../permissions/permission.service.js';
import { PrismaService } from '../prisma.service.js';
import { AuthSettings } from './settings.js';
import { MailPort, type Purpose } from './mail.js';
import { CONSENT_VERSION } from '../reader/consent.js';

type Tx = Prisma.TransactionClient;
export type Subject = { userId: string; sessionId: string };
const profile = { id: true, email: true, name: true, emailVerifiedAt: true } as const;
const passwordOptions = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;
export const hashPassword = (password: string) => argon2.hash(password, passwordOptions);
const randomToken = () => randomBytes(32).toString('base64url');

@Injectable()
export class IdentityService {
  private readonly dummy = hashPassword(randomToken());

  constructor(private readonly db: PrismaService, private readonly settings: AuthSettings, private readonly mail: MailPort,
    private readonly permissions: PermissionService) {}

  private digest(kind: 'session' | Purpose, raw: string) {
    return createHmac('sha256', this.settings.values.AUTH_SECRET).update(kind + ':' + raw).digest('hex');
  }

  private audit(tx: Tx, action: string, actor: string | null, object: string | null) {
    return tx.auditEvent.create({ data: { action, actor, object } });
  }

  // All changes for one account acquire this lock first. Status, password and
  // session checks for a write are repeated after taking the lock.
  private async lock(tx: Tx, id: string) {
    await tx.$queryRaw`SELECT id FROM auth_user WHERE id = ${id}::uuid FOR UPDATE`;
  }

  private async challenge(tx: Tx, userId: string, purpose: Purpose, staffAuthorised = false) {
    await tx.authChallenge.deleteMany({ where: { userId, purpose, consumedAt: null } });
    const token = randomToken();
    await tx.authChallenge.create({ data: { userId, purpose, staffAuthorised, digest: this.digest(purpose, token),
      expiresAt: new Date(Date.now() + 15 * 60_000) } });
    return token;
  }

  private deliver(email: string, purpose: Purpose, token: string) {
    const page = purpose === 'verify_email' ? 'verify-email' : 'reset-password';
    return this.mail.send({ to: email, purpose, url: process.env.FRONTEND_URL + '/' + page + '#' + token });
  }

  async register(email: string, name: string, password: string, newsletter = false) {
    const passwordHash = await hashPassword(password);
    const token = await this.db.$transaction(async tx => {
      const id = randomUUID();
      const created = await tx.authUser.createMany({ data: [{ id, email, name }], skipDuplicates: true });
      if (!created.count) return null;
      await tx.credential.create({ data: { userId: id, passwordHash } });
      await this.audit(tx, 'register', id, id);
      if (newsletter) {
        await tx.readerPreference.create({data:{userId:id,newsletterOptIn:true,alertFrequency:'off'}});
        await tx.consentEvent.create({data:{userId:id,purpose:'newsletter',granted:true,noticeVersion:CONSENT_VERSION,source:'registration'}});
      }
      return this.challenge(tx, id, 'verify_email');
    });
    if (token) await this.deliver(email, 'verify_email', token);
  }

  async request(email: string, purpose: Purpose) {
    const token = await this.db.$transaction(async tx => {
      const found = await tx.authUser.findUnique({ where: { email }, select: { id: true } });
      if (found) await this.lock(tx, found.id);
      const user = found && await tx.authUser.findUnique({ where: { id: found.id } });
      await this.audit(tx, purpose === 'reset_password' ? 'password_reset_requested' : 'verification_requested', null, user?.id ?? null);
      if (!user || user.status !== 'active') return null;
      if (purpose === 'verify_email' ? user.emailVerifiedAt : !user.emailVerifiedAt) return null;
      // Staff password recovery links are issued only by a different, freshly assured Administrator.
      if (purpose === 'reset_password' && await tx.staffAssignment.count({ where: { userId: user.id, revokedAt: null } })) return null;
      return this.challenge(tx, user.id, purpose);
    });
    if (token) await this.deliver(email, purpose, token);
  }

  async consume(purpose: Purpose, raw: string, password?: string) {
    const digest = this.digest(purpose, raw);
    await this.db.$transaction(async tx => {
      const record = await tx.authChallenge.findUnique({ where: { digest } });
      if (!record) throw new BadRequestException();
      await this.lock(tx, record.userId);
      const user = await tx.authUser.findUnique({ where: { id: record.userId } });
      if (!user || user.status !== 'active') throw new BadRequestException();
      if (purpose === 'reset_password' && !record.staffAuthorised &&
          await tx.staffAssignment.count({ where: { userId: user.id, revokedAt: null } })) throw new BadRequestException();
      const changed = await tx.$executeRaw`UPDATE auth_challenge SET "consumedAt" = clock_timestamp()
        WHERE id = ${record.id}::uuid AND purpose = ${purpose} AND "consumedAt" IS NULL AND "expiresAt" > clock_timestamp()`;
      if (changed !== 1) throw new BadRequestException();
      if (purpose === 'verify_email') {
        await tx.authUser.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } });
        await this.audit(tx, 'email_verified', user.id, record.id);
      } else {
        if (!password) throw new BadRequestException();
        await this.replacePassword(tx, user.id, password);
        await this.audit(tx, 'password_reset_completed', user.id, record.id);
      }
    });
  }

  async invalidatePassword(tx: Tx, userId: string) {
    await this.replacePassword(tx, userId, randomToken());
  }

  async recoveryChallenge(tx: Tx, userId: string) {
    return this.challenge(tx, userId, 'reset_password', true);
  }

  sendRecovery(email: string, token: string) {
    return this.deliver(email, 'reset_password', token);
  }

  private async replacePassword(tx: Tx, userId: string, password: string) {
    const passwordHash = await hashPassword(password);
    await tx.credential.update({ where: { userId }, data: { passwordHash } });
    await tx.authSession.deleteMany({ where: { userId } });
    await tx.authChallenge.deleteMany({ where: { userId, purpose: 'reset_password', consumedAt: null } });
  }

  async login(email: string, password: string, previous?: string, staffOnly = false) {
    // The shared address selects the owner only on the staff endpoint. Never
    // fall back to the reader's password or accept the internal account address.
    const owner = this.settings.ownerLogin;
    const ownerAttempt = staffOnly && email === owner?.login;
    const lookup = ownerAttempt ? owner.account : email;
    const result = await this.db.$transaction(async tx => {
      const found = email === owner?.account ? null :
        await tx.authUser.findUnique({ where: { email: lookup }, select: { id: true } });
      if (found) await this.lock(tx, found.id);
      const user = found && await tx.authUser.findUnique({ where: { id: found.id }, include: { credential: true } });
      const matches = await argon2.verify(user?.credential?.passwordHash ?? await this.dummy, password);
      if (!matches || !user?.emailVerifiedAt || user.status !== 'active' || user.email !== lookup) {
        await this.audit(tx, 'login_failure', null, user?.id ?? null);
        return null;
      }
      const staff = await tx.staffAssignment.findMany({ where: { userId: user.id, revokedAt: null }, select: { role: true, grantedAt: true } });
      if (staffOnly && !staff.some(grant => grant.role === 'administrator' || (!ownerAttempt && grant.role === 'editor'))) {
        await this.audit(tx, 'login_failure', null, user.id);
        return null;
      }
      if (previous) await tx.authSession.deleteMany({ where: { userId: user.id, digest: this.digest('session', previous) } });
      const raw = randomToken();
      const signedInAt = new Date();
      const session = await tx.authSession.create({ data: { userId: user.id, digest: this.digest('session', raw),
        createdAt: signedInAt, restricted: staff.length > 0 &&
          !this.permissions.environmentAdminPasswordOnly(user.email, staff, signedInAt),
        expiresAt: new Date(Date.now() + this.settings.values.COOKIE_LIFETIME_SECONDS * 1000) } });
      await this.audit(tx, 'login_success', user.id, session.id);
      return raw;
    });
    if (!result) throw new UnauthorizedException();
    return result;
  }

  private activeSession() {
    return { expiresAt: { gt: new Date() }, user: { status: 'active', emailVerifiedAt: { not: null } } };
  }

  // Internal transaction capability; only successful factor verification calls it.
  async upgradeMfa(tx: Tx, subject: Subject, expiresAt: Date) {
    const raw = randomToken(), now = new Date();
    // PostgreSQL defaults retain microseconds; JS dates have millisecond precision.
    // Bind both timestamps explicitly to avoid a same-millisecond ordering failure.
    const session = await tx.authSession.create({ data: { userId: subject.userId, digest: this.digest('session', raw),
      createdAt: now, expiresAt, mfaVerifiedAt: now, assuranceLevel: 'mfa', restricted: false } });
    const deleted = await tx.authSession.deleteMany({ where: { id: subject.sessionId, userId: subject.userId } });
    if (deleted.count !== 1) throw new UnauthorizedException();
    await this.audit(tx, 'mfa_session_upgraded', subject.userId, session.id);
    return raw;
  }

  async resolve(raw: string | undefined): Promise<Subject> {
    if (!raw) throw new UnauthorizedException();
    const [session] = await this.db.$queryRaw<{id:string;userId:string}[]>`
      SELECT s.id,s."userId" FROM auth_session s JOIN auth_user u ON u.id=s."userId"
      WHERE s.digest=${this.digest('session',raw)} AND s."expiresAt">clock_timestamp()
        AND u.status='active' AND u."emailVerifiedAt" IS NOT NULL`;
    if (!session) throw new UnauthorizedException();
    return { userId: session.userId, sessionId: session.id };
  }

  me(subject: Subject) {
    return this.db.authUser.findUniqueOrThrow({ where: { id: subject.userId }, select: profile });
  }

  list(subject: Subject) {
    return this.db.authSession.findMany({ where: { userId: subject.userId, expiresAt: { gt: new Date() } },
      select: { id: true, createdAt: true, expiresAt: true }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }] });
  }

  private async authorized(tx: Tx, subject: Subject) {
    await this.lock(tx, subject.userId);
    const session = await tx.authSession.findFirst({ where: { id: subject.sessionId, userId: subject.userId, ...this.activeSession() } });
    if (!session) throw new UnauthorizedException();
  }

  async revoke(subject: Subject, action: 'logout' | 'logout_everywhere' | 'session_revoked', id?: string) {
    await this.db.$transaction(async tx => {
      await this.authorized(tx, subject);
      const target = action === 'logout_everywhere' ? undefined : id ?? subject.sessionId;
      const deleted = await tx.authSession.deleteMany({ where: { userId: subject.userId, id: target } });
      if (!deleted.count) throw new NotFoundException();
      await this.audit(tx, action, subject.userId, target ?? subject.userId);
    });
  }

  async change(subject: Subject, current: string, replacement: string) {
    await this.db.$transaction(async tx => {
      await this.authorized(tx, subject);
      const cred = await tx.credential.findUniqueOrThrow({ where: { userId: subject.userId } });
      if (!await argon2.verify(cred.passwordHash, current)) throw new UnauthorizedException();
      await this.replacePassword(tx, subject.userId, replacement);
      await this.audit(tx, 'password_changed', subject.userId, subject.userId);
    });
  }

  // Reader suspension stays internal until the Reader Management package.
  async suspend(userId: string, subject: Subject) {
    await this.db.$transaction(async tx => {
      await this.permissions.lockActor(tx, subject);
      await this.lock(tx, userId);
      await this.permissions.require(subject, 'reader.suspend', tx);
      if (await tx.staffAssignment.count({ where: { userId, revokedAt: null } })) throw new ForbiddenException();
      const prior = await tx.authUser.findUniqueOrThrow({ where: { id: userId } });
      await tx.authUser.update({ where: { id: userId }, data: { status: 'suspended' } });
      await tx.authSession.deleteMany({ where: { userId } });
      await tx.authChallenge.deleteMany({ where: { userId, consumedAt: null } });
      await tx.auditEvent.create({ data: { action: 'account_suspended', actor: subject.userId, object: userId,
        oldValues: { status: prior.status }, newValues: { status: 'suspended' } } });
    });
  }
}
