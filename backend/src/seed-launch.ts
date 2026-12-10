import "dotenv/config";
import { PrismaClient } from "./generated/prisma/client.js";
import { localSeedUrl } from "./seed-environment.js";
import { createAdapter } from "./prisma.service.js";
import { ensureLaunch } from "./releases/entitlements.js";
const db = new PrismaClient({ adapter: createAdapter(localSeedUrl()) });
try {
  for (const org of await db.organisation.findMany({ select: { id: true } }))
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM organisation WHERE id=${org.id}::uuid FOR UPDATE`;
      await ensureLaunch(tx, org.id);
    });
} finally {
  await db.$disconnect();
}
