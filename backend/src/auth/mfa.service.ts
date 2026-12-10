import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { Secret, TOTP } from 'otpauth';
import type { MfaCredential, Prisma } from '../generated/prisma/client.js';
import { PermissionService } from '../permissions/permission.service.js';
import { PrismaService } from '../prisma.service.js';
import { IdentityService, type Subject } from './identity.service.js';
import { backupDigest, decryptMfaSecret, encryptMfaSecret } from './mfa-crypto.js';
import { MFA_OPTIONS as options } from './mfa-options.js';
import { AuthSettings } from './settings.js';

type Tx = Prisma.TransactionClient;
type Session = Awaited<ReturnType<PermissionService['load']>>;
export type MfaInput = { code: string } | { backupCode: string };

@Injectable()
export class MfaService {
  constructor(private readonly db: PrismaService, private readonly permissions: PermissionService,
    private readonly settings: AuthSettings, private readonly identity: IdentityService) {}

  private key() { return Buffer.from(this.settings.values.MFA_ENCRYPTION_KEY, 'base64url'); }

  private staff(session: Session) {
    if (!session.user.staffAssignments.length) throw new ForbiddenException();
  }

  private audit(tx: Tx, action: string, actor: string, object: string | null) {
    return tx.auditEvent.create({ data: { action, actor, object } });
  }

  private async active(tx: Tx, userId: string) {
    return tx.mfaCredential.findUnique({ where: { userId_state: { userId, state: 'active' } } });
  }

  private requireAssured(session: Session) {
    if (!this.permissions.isAssured(session)) throw new ForbiddenException();
  }

  private totp(credential: MfaCredential) {
    const secret = decryptMfaSecret(this.key(), credential.userId, credential.id, credential.encryptedSecret);
    return new TOTP({ issuer: options.issuer, label: 'staff-' + credential.userId,
      secret: Secret.fromBase32(secret), algorithm: options.algorithm, digits: options.digits, period: options.period });
  }

  private async consumeTotp(tx: Tx, credential: MfaCredential, code: string) {
    const otp = this.totp(credential), timestamp = Date.now();
    const delta = otp.validate({ token: code, timestamp, window: options.window,
      afterCounter: Number(credential.lastAcceptedStep) });
    if (delta === null) return false;
    const step = BigInt(otp.counter({ timestamp }) + delta);
    const changed = await tx.mfaCredential.updateMany({ where: { id: credential.id, lastAcceptedStep: { lt: step } },
      data: { lastAcceptedStep: step } });
    return changed.count === 1;
  }

  private async backupSet(tx: Tx, credentialId: string) {
    const codes = Array.from({ length: options.backupCount }, () => randomBytes(options.backupBytes).toString('base64url'));
    await tx.mfaBackupCode.deleteMany({ where: { credentialId } });
    await tx.mfaBackupCode.createMany({ data: codes.map(code => ({ id: randomUUID(), credentialId, digest: backupDigest(credentialId, code) })) });
    return { backupCodes: codes };
  }

  // Counters and failure event commit before throwing a uniform authentication
  // error. Success, single use, rotation and its events share this transaction.
  private async attempt<T>(subject: Subject, ip: string, run: (tx: Tx, session: Session) => Promise<T | null>): Promise<T> {
    const result = await this.db.$transaction(async tx => {
      const session = await this.permissions.lockActor(tx, subject);
      this.staff(session);
      const buckets = (['user', 'ip'] as const).map(kind => ({ kind,
        key: createHmac('sha256', this.settings.values.AUTH_SECRET)
          .update('mfa-limit:' + kind + ':' + (kind === 'user' ? subject.userId : ip)).digest('hex') }))
        .sort((a, b) => a.key.localeCompare(b.key));
      // Stable lock order works even when distinct users share an IP on replicas.
      for (const bucket of buckets) {
        await tx.$executeRaw`INSERT INTO mfa_attempt (key,kind,window_started_at,failed_count)
          VALUES (${bucket.key},${bucket.kind},clock_timestamp(),0) ON CONFLICT (key) DO NOTHING`;
      }
      const keys = buckets.map(b => b.key);
      await tx.$queryRaw`SELECT key FROM mfa_attempt WHERE key IN (${keys[0]},${keys[1]}) ORDER BY key FOR UPDATE`;
      await tx.mfaAttempt.updateMany({ where: { key: { in: keys },
        windowStartedAt: { lte: new Date(Date.now() - options.attempts.windowMs) } },
        data: { failedCount: 0, windowStartedAt: new Date() } });
      const rows = await tx.mfaAttempt.findMany({ where: { key: { in: keys } } });
      const throttled = rows.some(row => row.failedCount >= options.attempts[row.kind as 'user' | 'ip']);
      const value = throttled ? null : await run(tx, session);
      if (value === null) {
        if (!throttled) await tx.mfaAttempt.updateMany({ where: { key: { in: keys } }, data: { failedCount: { increment: 1 } } });
        await this.audit(tx, 'mfa_challenge_failed', subject.userId, null);
      }
      return value;
    });
    if (result === null) throw new UnauthorizedException();
    return result;
  }

  begin(subject: Subject) {
    return this.db.$transaction(async tx => {
      const session = await this.permissions.lockActor(tx, subject);
      this.staff(session);
      if (await this.active(tx, subject.userId)) this.permissions.requireFresh(session);
      // An active credential and its codes are untouched until an assured confirm.
      await tx.mfaCredential.deleteMany({ where: { userId: subject.userId, state: 'pending' } });
      const id = randomUUID(), secret = new Secret({ size: options.secretBytes });
      await tx.mfaCredential.create({ data: { id, userId: subject.userId, state: 'pending',
        encryptedSecret: encryptMfaSecret(this.key(), subject.userId, id, secret.base32) } });
      await this.audit(tx, 'mfa_enrolment_started', subject.userId, id);
      const otp = new TOTP({ issuer: options.issuer, label: 'staff-' + subject.userId, secret,
        algorithm: options.algorithm, digits: options.digits, period: options.period });
      return { otpauthUri: otp.toString() };
    });
  }

  confirm(subject: Subject, ip: string, code: string) {
    return this.attempt(subject, ip, async (tx, session) => {
      const active = await this.active(tx, subject.userId);
      if (active) this.permissions.requireFresh(session);
      const pending = await tx.mfaCredential.findUnique({ where: { userId_state: { userId: subject.userId, state: 'pending' } } });
      if (!pending || Date.now() - +pending.createdAt > options.pendingLifetimeMs || !await this.consumeTotp(tx, pending, code)) return null;
      if (active) await tx.mfaCredential.delete({ where: { id: active.id } });
      await tx.mfaCredential.update({ where: { id: pending.id }, data: { state: 'active', activatedAt: new Date() } });
      await tx.authSession.deleteMany({ where: { userId: subject.userId, id: { not: subject.sessionId } } });
      await tx.authSession.update({ where: { id: subject.sessionId },
        data: { restricted: true, assuranceLevel: 'password', mfaVerifiedAt: null } });
      const codes = await this.backupSet(tx, pending.id);
      await this.audit(tx, 'mfa_enrolment_confirmed', subject.userId, pending.id);
      return codes;
    });
  }

  verify(subject: Subject, ip: string, input: MfaInput) {
    return this.attempt(subject, ip, async (tx, session) => {
      const credential = await this.active(tx, subject.userId);
      if (!credential) return null;
      if ('backupCode' in input) {
        const digest = backupDigest(credential.id, input.backupCode);
        const used = await tx.$queryRaw<{ id: string }[]>`UPDATE mfa_backup_code SET used_at=clock_timestamp()
          WHERE credential_id=${credential.id}::uuid AND digest=${digest} AND used_at IS NULL RETURNING id`;
        if (used.length !== 1) return null;
        await this.audit(tx, 'mfa_backup_code_used', subject.userId, credential.id);
      } else if (!await this.consumeTotp(tx, credential, input.code)) return null;
      const raw = await this.identity.upgradeMfa(tx, subject, session.expiresAt);
      await this.audit(tx, 'mfa_challenge_succeeded', subject.userId, credential.id);
      return raw;
    });
  }

  regenerate(subject: Subject, ip: string, code: string) {
    return this.attempt(subject, ip, async (tx, session) => {
      this.requireAssured(session);
      const credential = await this.active(tx, subject.userId);
      if (!credential || !await this.consumeTotp(tx, credential, code)) return null;
      const codes = await this.backupSet(tx, credential.id);
      await this.audit(tx, 'mfa_backup_codes_regenerated', subject.userId, credential.id);
      return codes;
    });
  }
}
