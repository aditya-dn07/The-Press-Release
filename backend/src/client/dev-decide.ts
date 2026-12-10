import "dotenv/config";
import { NestFactory } from "@nestjs/core";
import { z } from "zod";
import { AppModule } from "../app.module.js";
import { PrismaService } from "../prisma.service.js";
import { ClientNotifications } from "./notifications.service.js";
import { decideOrganisation } from "./decision.js";
async function main() {
  const url = URL.parse(process.env.DATABASE_URL ?? "");
  if (
    process.env.NODE_ENV !== "development" ||
    !url ||
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)
  )
    throw Error("Local development database required");
  const args = z
    .tuple([
      z.string().regex(/^[a-z0-9-]+$/),
      z.literal("--decision"),
      z.enum(["verified", "rejected", "suspended"]),
      z.literal("--note"),
      z.string().trim().min(1).max(4000),
    ])
    .parse(process.argv.slice(2));
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  try {
    const db = app.get(PrismaService),
      notifications = app.get(ClientNotifications);
    const org = await db.organisation.findUniqueOrThrow({
      where: { slug: args[0] },
    });
    const status = args[2] === "rejected" ? "denied" : args[2];
    await db.$transaction(async (tx) => {
      const systemId = "ee519a63-cedf-4468-af37-dded328f727a";
      const identity = await tx.authUser.upsert({
        where: { id: systemId },
        update: {},
        create: {
          id: systemId,
          name: "LOCAL DEVELOPMENT SYSTEM",
          email: "local-decision-system@example.invalid",
          status: "suspended",
        },
      });
      if (
        identity.name !== "LOCAL DEVELOPMENT SYSTEM" ||
        identity.status !== "suspended" ||
        identity.email !== "local-decision-system@example.invalid"
      )
        throw Error("Reserved system identity is unavailable");
      return decideOrganisation(
        tx,
        notifications,
        org.id,
        status,
        args[4],
        systemId,
        status === "denied" ? args[4] : undefined,
        "LOCAL DEVELOPMENT SYSTEM",
      );
    });
    await notifications.flush(org.id);
    console.info("LOCAL DEVELOPMENT SYSTEM decision recorded.");
  } finally {
    await app.close();
  }
}
main().catch(() => {
  console.error(
    "Decision refused. Check development mode, slug, transition and note.",
  );
  process.exitCode = 1;
});
