import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { z } from 'zod';
import { createHmac } from 'node:crypto';
import * as argon2 from 'argon2';
import type { PrismaClient } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma.service.js';

const action = 'environment_admin_configured';
const options = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;
type AdminConfiguration = { email: string; password: string; name: string; accountEmail?: string; loginFingerprint?: string };
const loginAction = 'environment_admin_login_changed';

export function environmentAdminSettings(env: NodeJS.ProcessEnv): AdminConfiguration | null {
  const enabled = env.ADMIN_ENV_ENABLED ?? 'false';
  if (!['true', 'false'].includes(enabled)) throw new Error('Invalid ADMIN_ENV_ENABLED');
  if (enabled === 'false') return null;
  const parsed = z.object({
    ADMIN_EMAIL: z.string().trim().toLowerCase().max(254).pipe(z.email()),
    ADMIN_ACCOUNT_EMAIL: z.preprocess(value => value === '' ? undefined : value,
      z.string().trim().toLowerCase().max(254).pipe(z.email()).optional()),
    ADMIN_PASSWORD: z.string().min(12).max(256),
    ADMIN_NAME: z.string().trim().min(1).max(120).default('Site Administrator'),
  }).safeParse(env);
  if (!parsed.success) throw new Error('Invalid environment administrator configuration: ' +
    [...new Set(parsed.error.issues.map(issue => issue.path[0]))].join(', '));
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password, ADMIN_NAME: name, ADMIN_ACCOUNT_EMAIL: accountEmail } = parsed.data;
  if (!accountEmail || accountEmail === email) return { email, password, name };
  if (!env.AUTH_SECRET) throw new Error('AUTH_SECRET required for a separate administrator login');
  return { email, password, name, accountEmail,
    loginFingerprint: createHmac('sha256',env.AUTH_SECRET).update('owner-login:'+email).digest('hex') };
}

/** Operator-only configuration. No public endpoint can grant this role or read these credentials. */
export async function syncEnvironmentAdministrator(db: PrismaClient, config: AdminConfiguration) {
  const passwordHash = await argon2.hash(config.password, options);
  return db.$transaction(async tx => {
    await tx.$executeRaw`LOCK TABLE staff_assignment IN SHARE ROW EXCLUSIVE MODE`;
    const marker = await tx.auditEvent.findFirst({ where: { action }, orderBy: { createdAt: 'asc' } });
    if (config.accountEmail && (!marker?.object || !config.loginFingerprint))
      throw new Error('A separate login requires an existing managed administrator.');
    let user = marker?.object
      ? await tx.authUser.findUnique({ where: { id: marker.object }, include: { credential: true, staffAssignments: true } })
      : await tx.authUser.findUnique({ where: { email: config.email }, include: { credential: true, staffAssignments: true } });
    if (marker && (!user || user.status !== 'active' ||
        !user.staffAssignments.some(assignment => assignment.role === 'administrator' && !assignment.revokedAt)))
      return 'unavailable'; // Never reactivate suspended accounts or restore a revoked grant on restart.
    if (!marker) {
      if (user && (user.status !== 'active' || !user.emailVerifiedAt ||
          !user.staffAssignments.some(assignment => assignment.role === 'administrator' && !assignment.revokedAt)))
        throw new Error('Environment administrator email belongs to an ineligible account. No changes made.');
      if (!user) {
        if (await tx.staffAssignment.count({ where: { role: 'administrator', revokedAt: null } }))
          throw new Error('An administrator already exists. Configure that existing administrator before enabling environment management.');
        user = await tx.authUser.create({ data: { email: config.email, name: config.name,
          emailVerifiedAt: new Date(), credential: { create: { passwordHash } },
          staffAssignments: { create: { role: 'administrator' } } }, include: { credential: true, staffAssignments: true } });
        await tx.auditEvent.create({ data: { action, object: user.id, oldValues: { roles: [] },
          newValues: { roles: ['administrator'], source: 'operator_environment' } } });
        return 'created';
      }
      await tx.auditEvent.create({ data: { action, object: user.id,
        newValues: { roles: ['administrator'], source: 'operator_environment' } } });
    }
    if (!user) throw new Error('Environment administrator is unavailable.');
    await tx.$queryRaw`SELECT id FROM auth_user WHERE id = ${user.id}::uuid FOR UPDATE`;
    const accountEmail = config.accountEmail ?? config.email;
    if (config.accountEmail) {
      if (user.email !== config.accountEmail || !user.emailVerifiedAt)
        throw new Error('The pinned account must match the existing administrator.');
      if (await tx.staffAssignment.count({ where: { user: { email: config.email }, revokedAt: null } }))
        throw new Error('Another staff member already uses this login.');
    }
    // Remember only a keyed fingerprint so a login change invalidates owner
    // sessions once, without recording addresses or signing out readers.
    const lastLogin = await tx.auditEvent.findFirst({ where: { action: loginAction, object: user.id },
      orderBy: { createdAt: 'desc' }, select: { newValues: true } });
    const previous = lastLogin?.newValues as { fingerprint?: string } | null;
    const loginChanged = previous?.fingerprint !== config.loginFingerprint;
    const emailChanged = user.email !== accountEmail;
    const passwordChanged = !user.credential || !await argon2.verify(user.credential.passwordHash, config.password);
    const nameChanged = user.name !== config.name;
    if (!emailChanged && !passwordChanged && !nameChanged && !loginChanged) return 'unchanged';
    const collision = emailChanged && await tx.authUser.findUnique({ where: { email: accountEmail }, select: { id: true } });
    if (collision) throw new Error('Environment administrator email is already in use. No changes made.');
    if (emailChanged || nameChanged)
      await tx.authUser.update({ where: { id: user.id }, data: { email: accountEmail, name: config.name } });
    if (loginChanged) await tx.auditEvent.create({ data: { action: loginAction, object: user.id,
      newValues: config.loginFingerprint ? { fingerprint: config.loginFingerprint } : {} } });
    if (passwordChanged) await tx.credential.upsert({ where: { userId: user.id },
      create: { userId: user.id, passwordHash }, update: { passwordHash } });
    if (emailChanged || passwordChanged || loginChanged) {
      await tx.authSession.deleteMany({ where: { userId: user.id } });
      await tx.authChallenge.deleteMany({ where: { userId: user.id, consumedAt: null } });
    }
    if (emailChanged || passwordChanged || nameChanged) await tx.auditEvent.create({ data: { action: 'environment_admin_updated', object: user.id,
      newValues: { fields: [...(emailChanged ? ['email'] : []), ...(passwordChanged ? ['password'] : []), ...(nameChanged ? ['name'] : [])] } } });
    return 'updated';
  }, { isolationLevel: 'ReadCommitted', timeout: 10000 });
}

@Injectable()
export class EnvironmentAdministrator implements OnApplicationBootstrap {
  constructor(private readonly db: PrismaService) {}
  async onApplicationBootstrap() {
    // Test databases must never inherit an operator credential from an ignored local .env.
    if (process.env.NODE_ENV === 'test') return;
    const config = environmentAdminSettings(process.env);
    if (!config) return;
    let result;
    try { result = await syncEnvironmentAdministrator(this.db, config); }
    catch { throw new Error('Environment administrator synchronisation failed. Check operator settings and database availability.'); }
    if (result === 'unavailable') process.stderr.write('Environment administrator access is inactive; credentials were not synchronised.\n');
  }
}
