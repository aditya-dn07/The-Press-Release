import 'dotenv/config';
import { z } from 'zod';
import { PrismaClient } from '../generated/prisma/client.js';
import { createAdapter } from '../prisma.service.js';

class Refusal extends Error {}

function localDatabaseUrl() {
  const url = URL.parse(process.env.DATABASE_URL ?? '');
  if (!['development', 'test'].includes(process.env.NODE_ENV ?? '') || !url ||
      !['postgres:', 'postgresql:'].includes(url.protocol) ||
      !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
      url.pathname.length < 2 || url.search || url.hash) {
    throw new Refusal('A local development or test PostgreSQL database is required.');
  }
  return url.href;
}

async function main() {
  const [flag, id, ...extra] = process.argv.slice(2);
  if (flag !== '--user-id' || !z.uuid().safeParse(id).success || extra.length) {
    throw new Refusal('Usage: npm run staff:bootstrap -- --user-id <verified-user-uuid>');
  }
  const db = new PrismaClient({ adapter: createAdapter(localDatabaseUrl()) });
  const action = 'first_admin_bootstrapped';
  try {
    await db.$transaction(async tx => {
      // There is no Administrator row to lock on a fresh database. Serialize
      // the empty-table check with other bootstraps and all staff writers.
      await tx.$executeRaw`LOCK TABLE staff_assignment IN SHARE ROW EXCLUSIVE MODE`;
      if (await tx.staffAssignment.findFirst({ where: { role: 'administrator' } }) ||
          await tx.auditEvent.findFirst({ where: { action } })) {
        throw new Refusal('First-administrator bootstrap is closed.');
      }
      const eligible = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM auth_user WHERE id = ${id}::uuid
          AND status = 'active' AND "emailVerifiedAt" IS NOT NULL FOR UPDATE`;
      if (!eligible.length) throw new Refusal('An active, verified account is required.');

      await tx.staffAssignment.create({ data: { userId: id, role: 'administrator' } });
      await tx.authChallenge.deleteMany({ where: { userId: id, purpose: 'reset_password', consumedAt: null } });
      await tx.authSession.deleteMany({ where: { userId: id } });
      // Out-of-band operator action: the recipient is the object, never the actor.
      await tx.auditEvent.create({ data: { action, object: id, oldValues: { roles: [] }, newValues: { roles: ['administrator'] } } });
    }, { isolationLevel: 'ReadCommitted' });
  } finally {
    await db.$disconnect();
  }
  process.stdout.write('First Administrator assigned. Staff MFA enrolment is pending.\n');
}

main().catch((error: unknown) => {
  process.stderr.write((error instanceof Refusal ? error.message : 'Bootstrap failed. Check local database and audit availability.') + '\n');
  process.exitCode = 1;
});
