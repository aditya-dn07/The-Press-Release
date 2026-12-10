import "dotenv/config";
import sharp from "sharp";
import { createHash, randomBytes } from "node:crypto";
import { PrismaClient, Prisma } from "./generated/prisma/client.js";
import { createAdapter } from "./prisma.service.js";
import { localSeedUrl } from "./seed-environment.js";
import { LocalStorage } from "./media/storage.js";
import { processImage } from "./media/process.js";
import { rightsVersion } from "./media/policy.js";
import type { Variant } from "./media/media.service.js";
const db = new PrismaClient({ adapter: createAdapter(localSeedUrl()) }),
  storage = new LocalStorage();
try {
  for (let n = 1; n <= 12; n++) {
    const keys: string[] = [];
    try {
      await db.$transaction(
        async (tx) => {
          await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext('demo-media-seed'))`;
          const r = await tx.release.findUniqueOrThrow({
            where: { slug: "demo-bulletin-" + String(n).padStart(2, "0") },
            include: {
              releaseVersionRows: { orderBy: { number: "desc" }, take: 1 },
            },
          });
          if (!r.isDemo || r.status !== "Published")
            throw Error("Reserved demo release is not eligible");
          if (r.publishedVersionId) return;
          const previous = r.releaseVersionRows[0];
          if (!previous)
            throw Error("Demo release requires an existing submitted version");
          const raw = await sharp({
            create: {
              width: 640,
              height: 400,
              channels: 3,
              background: { r: 30 + n * 5, g: 80 + n * 3, b: 120 + n * 2 },
            },
          })
            .png()
            .toBuffer();
          const processed = await processImage(raw),
            variants: Record<string, Variant> = {};
          for (const [kind, v] of Object.entries(processed.variants)) {
            const saved = await storage.put(v.bytes, v.mime);
            keys.push(saved.key);
            variants[kind] = {
              key: saved.key,
              mime: v.mime,
              width: v.width,
              height: v.height,
              size: saved.size,
              etag: createHash("sha256").update(v.bytes).digest("hex"),
            };
          }
          const asset = await tx.mediaAsset.create({
            data: {
              organisationId: r.organisationId,
              uploaderId: previous.submittedById,
              storageKey: variants.hero.key,
              mimeType: "image/webp",
              sizeBytes: BigInt(
                Object.values(variants).reduce((s, v) => s + v.size, 0),
              ),
              width: processed.width,
              height: processed.height,
              altText: "Demo placeholder image generated locally",
              rightsDeclaration: rightsVersion,
              rightsAcceptedAt: new Date(),
              processed: true,
              isDemo: true,
              publicId: randomBytes(24).toString("base64url"),
              variants,
            },
          });
          const image = {
            assetId: asset.id,
            publicId: asset.publicId,
            altText: "Demo placeholder image generated locally",
            caption: "Locally generated demo placeholder.",
            credit: "Demo generator",
            position: 0,
            hero: true,
          };
          await tx.releaseMedia.create({
            data: {
              releaseId: r.id,
              organisationId: r.organisationId,
              assetId: asset.id,
              altText: image.altText,
              caption: image.caption,
              credit: image.credit,
              position: 0,
              hero: true,
            },
          });
          const snapshot = {
            ...(previous.snapshot as Prisma.JsonObject),
            media: {
              seed: "phase4c-public-v1",
              images: [image],
              socialImageAssetId: asset.id,
              videoUrl: null,
            },
          };
          const version = await tx.releaseVersion.create({
            data: {
              organisationId: r.organisationId,
              releaseId: r.id,
              submittedById: previous.submittedById,
              number: previous.number + 1,
              snapshot,
            },
          });
          await tx.versionMedia.create({
            data: {
              organisationId: r.organisationId,
              releaseId: r.id,
              versionId: version.id,
              assetId: asset.id,
            },
          });
          await tx.release.update({
            where: { id: r.id },
            data: { publishedVersionId: version.id },
          });
        },
        { timeout: 30000 },
      );
    } catch (e) {
      await Promise.all(keys.map((k) => storage.remove(k)));
      throw e;
    }
  }
} finally {
  await db.$disconnect();
}
