import { cleanRich, imageRefs } from "../releases/format.js";
import { effectivePlan } from "../releases/entitlements.js";
import { releaseBudget } from "../releases/budget.js";
import { Injectable, NotFoundException } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import { PrismaService } from "../prisma.service.js";
import { Prisma, type MediaAsset } from "../generated/prisma/client.js";
import type { Subject } from "../auth/identity.service.js";
import { ClientService } from "../client/client.service.js";
import { assetFiles, StoragePort } from "./storage.js";
import { processImage } from "./process.js";
import {
  mediaLimits,
  rightsVersion,
  rightsWording,
  uploadLimit,
  videoLink,
} from "./policy.js";
import { editable } from "../releases/state.js";
import { ReleaseError } from "../releases/errors.js";
type Tx = Prisma.TransactionClient;
export type Variant = {
  key: string;
  mime: string;
  width: number;
  height: number;
  size: number;
  etag: string;
};
export const variants = (a: MediaAsset) =>
  a.variants as unknown as Record<string, Variant>;
const error = (code: string, message: string, status = 400) =>
  new ReleaseError(status, { code, message });
@Injectable()
export class MediaService {
  constructor(
    private readonly db: PrismaService,
    private readonly clients: ClientService,
    private readonly storage: StoragePort,
  ) {}
  private buckets = new Map<string, { n: number; until: number }>();
  budget(s: Subject, upload = false) {
    releaseBudget(s.userId);
    if (!upload) return;
    const now = Date.now(),
      key = (upload ? "upload:" : "media:") + s.userId;
    for (const [k, v] of this.buckets)
      if (v.until <= now) this.buckets.delete(k);
    const b = this.buckets.get(key) ?? {
      n: 0,
      until: now + (upload ? 3600000 : 60000),
    };
    this.buckets.set(key, b);
    if (++b.n > mediaLimits.uploadsPerHour)
      throw error("rate_limited", "Too many media actions. Please wait.", 429);
  }
  async scoped(tx: Tx, s: Subject, releaseId: string, revision?: number) {
    const { org } = await this.clients.own(tx, s);
    const r = await tx.release.findFirst({
      where: { id: releaseId, organisationId: org.id },
    });
    if (!r) throw new NotFoundException();
    if (revision !== undefined) {
      if (revision !== r.revision)
        throw new ReleaseError(409, {
          code: "stale_revision",
          message:
            "Another member saved this draft. Reload its current state before changing media.",
          current: { id: r.id, revision: r.revision, status: r.status },
        });
      if (!editable(r.status))
        throw error("release_locked", "This release is locked.", 409);
    }
    return r;
  }
  async usage(tx: Tx, organisationId: string) {
    const u = await tx.mediaAsset.aggregate({
      where: { organisationId },
      _count: true,
      _sum: { sizeBytes: true },
    });
    return { assets: u._count, storageBytes: Number(u._sum.sizeBytes ?? 0) };
  }
  async state(
    tx: Tx,
    r: {
      id: string;
      organisationId: string;
      revision: number;
      videoUrl: string | null;
      socialImageAssetId: string | null;
    },
  ) {
    const rows = await tx.releaseMedia.findMany({
      where: { releaseId: r.id, organisationId: r.organisationId },
      include: { asset: true },
      orderBy: [{ position: "asc" }, { assetId: "asc" }],
    });
    return {
      revision: r.revision,
      videoUrl: r.videoUrl,
      socialImageAssetId: r.socialImageAssetId,
      images: rows.map((x) => ({
        id: x.assetId,
        publicId: x.asset.publicId,
        altText: x.altText,
        caption: x.caption,
        credit: x.credit,
        position: x.position,
        hero: x.hero,
        variants: Object.fromEntries(
          Object.entries(variants(x.asset)).map(([k, v]) => [
            k,
            {
              url: "/api/client/media/" + x.assetId + "/" + k,
              width: v.width,
              height: v.height,
              mime: v.mime,
              size: v.size,
            },
          ]),
        ),
      })),
      usage: await this.usage(tx, r.organisationId),
      limits: { ...mediaLimits, fileBytes: uploadLimit() },
      rightsVersion,
      rightsWording,
    };
  }
  list(s: Subject, id: string) {
    return this.db.$transaction(async (tx) =>
      this.state(tx, await this.scoped(tx, s, id)),
    );
  }
  usageFor(s: Subject) {
    return this.db.$transaction(async (tx) => {
      const { org } = await this.clients.own(tx, s);
      return {
        usage: await this.usage(tx, org.id),
        limits: { ...mediaLimits, fileBytes: uploadLimit() },
        rightsVersion,
        rightsWording,
      };
    });
  }
  private async audit(
    tx: Tx,
    s: Subject,
    r: { id: string; organisationId: string },
    action: string,
    oldValues: Prisma.InputJsonValue,
    newValues: Prisma.InputJsonValue,
  ) {
    await tx.auditEvent.create({
      data: {
        actor: s.userId,
        organisationId: r.organisationId,
        object: r.id,
        action,
        oldValues,
        newValues,
      },
    });
  }
  async upload(
    s: Subject,
    id: string,
    read: () => Promise<{ bytes: Buffer; revision: number }>,
  ) {
    this.budget(s, true);
    // Resolve ownership before accepting or decoding the body, and again under the mutation lock.
    await this.db.$transaction((tx) => this.scoped(tx, s, id));
    const input = await read();
    await this.db.$transaction((tx) => this.scoped(tx, s, id, input.revision));
    let processed: Awaited<ReturnType<typeof processImage>>;
    try {
      processed = await processImage(input.bytes);
    } catch {
      throw error(
        "invalid_image",
        "Use a static JPEG, PNG or WebP within the documented size and dimension limits.",
      );
    }
    return await this.db.$transaction(async (tx) => {
      const r = await this.scoped(tx, s, id, input.revision);
      const count = await tx.releaseMedia.count({ where: { releaseId: id } }),
        usage = await this.usage(tx, r.organisationId);
      const size = Object.values(processed.variants).reduce(
        (sum, v) => sum + v.bytes.length,
        0,
      );
      if (
        count >= mediaLimits.images ||
        usage.assets >= mediaLimits.assets ||
        usage.storageBytes + size > (await effectivePlan(tx,r.organisationId)).media.storageBytes
      )
        throw error(
          "media_limit",
          "The placeholder media allowance has been reached.",
          409,
        );
      const files = assetFiles(processed.variants);
      const asset = await tx.mediaAsset.create({
        data: {
          organisationId: r.organisationId,
          uploaderId: s.userId,
          storageKey: files.variants.hero.key,
          mimeType: "image/webp",
          sizeBytes: BigInt(size),
          width: processed.width,
          height: processed.height,
          altText: "",
          rightsDeclaration: rightsVersion,
          rightsAcceptedAt: new Date(),
          processed: true,
          publicId: randomBytes(24).toString("base64url"),
          ...files,
        },
      });
      const last = await tx.releaseMedia.aggregate({
        where: { releaseId: id },
        _max: { position: true },
      });
      await tx.releaseMedia.create({
        data: {
          releaseId: id,
          organisationId: r.organisationId,
          assetId: asset.id,
          position: (last._max.position ?? -1) + 1,
          hero: count === 0,
        },
      });
      const next = await tx.release.update({
        where: { id },
        data: { revision: { increment: 1 } },
      });
      await this.audit(
        tx,
        s,
        r,
        "media_uploaded",
        {},
        {
          assetId: asset.id,
          rightsVersion,
          sizeBytes: size,
          width: processed.width,
          height: processed.height,
        },
      );
      return this.state(tx, next);
    });
  }
  // Repair missing bytes without granting a way to edit a submitted release.
  async restore(s: Subject, id: string, assetId: string, read: () => Promise<{bytes: Buffer}>) {
    this.budget(s, true);
    const resolve = async (tx: Tx) => {
      const { org } = await this.clients.own(tx, s, true);
      const row = await tx.releaseMedia.findFirst({
        where: { organisationId: org.id, releaseId: id, assetId },
        include: { asset: true },
      });
      if (!row?.asset.processed || !row.asset.rightsAcceptedAt) throw new NotFoundException();
      return row.asset;
    };
    await this.db.$transaction(resolve);
    const input = await read();
    const processed = await processImage(input.bytes).catch(() => {
      throw error("invalid_image", "Choose the original JPEG, PNG or WebP image.");
    });
    return this.db.$transaction(async tx => {
      const asset = await resolve(tx);
      const metadata = variants(asset);
      const data = Object.entries(processed.variants).map(([name, v]) => {
        const original = metadata[name];
        if (!original || original.width !== v.width || original.height !== v.height ||
            original.size !== v.bytes.length || original.mime !== v.mime ||
            original.etag !== createHash("sha256").update(v.bytes).digest("hex"))
          throw error("image_mismatch", "This file does not match the original image. No changes were made.");
        return { key: original.key, assetId, bytes: new Uint8Array(v.bytes) };
      });
      const { count } = await tx.mediaObject.createMany({ data, skipDuplicates: true });
      if (count) await tx.auditEvent.create({ data: {
        actor: s.userId, organisationId: asset.organisationId, object: id,
        action: "media_restored", oldValues: {}, newValues: {assetId, variants: count},
      }});
      return { restored: count };
    });
  }
  async change(
    s: Subject,
    id: string,
    p: {
      revision: number;
      assetId?: string;
      altText?: string;
      caption?: string;
      credit?: string;
      order?: string[];
      hero?: string;
      social?: string | null;
      video?: string;
    },
    action: "metadata" | "order" | "hero" | "social" | "video" | "delete",
  ) {
    this.budget(s);
    const result = await this.db.$transaction(async (tx) => {
      const r = await this.scoped(tx, s, id, p.revision),
        rows = await tx.releaseMedia.findMany({
          where: { releaseId: id, organisationId: r.organisationId },
          include: { asset: true },
        });
      const ids = new Set(rows.map((x) => x.assetId));
      for (const asset of [p.assetId, p.hero, p.social, ...(p.order ?? [])])
        if (asset && !ids.has(asset)) throw new NotFoundException();
      const old = {
        videoUrl: r.videoUrl,
        socialImageAssetId: r.socialImageAssetId,
        images: rows.map((x) => ({
          id: x.assetId,
          altText: x.altText,
          caption: x.caption,
          credit: x.credit,
          position: x.position,
          hero: x.hero,
        })),
      };
      let cleanup: string[] = [];
      if (r.bodyRich && (action==="delete" || (action==="metadata"&&!p.altText?.trim()))) {
        const asset=rows.find(x=>x.assetId===p.assetId)?.asset;
        if(asset && imageRefs(cleanRich(r.bodyRich,"story",30000)).includes(asset.publicId))
          throw error("image_in_story","Remove the image from the story before deleting it or clearing its alt text.",409);
      }
      if (action === "metadata")
        await tx.releaseMedia.update({
          where: { releaseId_assetId: { releaseId: id, assetId: p.assetId! } },
          data: { altText: p.altText, caption: p.caption, credit: p.credit },
        });
      if (action === "order") {
        if (
          p.order?.length !== rows.length ||
          new Set(p.order).size !== rows.length
        )
          throw error("invalid_order", "Include each image exactly once.");
        for (const [position, assetId] of p.order.entries())
          await tx.releaseMedia.update({
            where: { releaseId_assetId: { releaseId: id, assetId } },
            data: { position },
          });
      }
      if (action === "hero") {
        await tx.releaseMedia.updateMany({
          where: { releaseId: id },
          data: { hero: false },
        });
        await tx.releaseMedia.update({
          where: { releaseId_assetId: { releaseId: id, assetId: p.hero! } },
          data: { hero: true },
        });
      }
      let social = p.social,
        video: string | null | undefined;
      if (action === "video") {
        try {
          video = videoLink(p.video!);
        } catch {
          throw error(
            "invalid_video",
            "Use an HTTPS YouTube or Vimeo link without credentials or a custom port.",
          );
        }
      }
      if (action === "delete") {
        const row = rows.find((x) => x.assetId === p.assetId)!;
        if (await tx.versionMedia.count({ where: { assetId: row.assetId } }))
          throw error(
            "asset_in_version",
            "An image in a submitted version cannot be deleted.",
            409,
          );
        await tx.releaseMedia.delete({
          where: { releaseId_assetId: { releaseId: id, assetId: row.assetId } },
        });
        await tx.mediaAsset.delete({ where: { id: row.assetId } });
        cleanup = Object.values(variants(row.asset)).map((v) => v.key);
        if (r.socialImageAssetId === row.assetId) social = null;
        if (row.hero) {
          const first = rows
            .filter((x) => x.assetId !== row.assetId)
            .sort((a, b) => a.position - b.position)[0];
          if (first)
            await tx.releaseMedia.update({
              where: {
                releaseId_assetId: { releaseId: id, assetId: first.assetId },
              },
              data: { hero: true },
            });
        }
      }
      const next = await tx.release.update({
        where: { id },
        data: {
          revision: { increment: 1 },
          ...(social !== undefined ? { socialImageAssetId: social } : {}),
          ...(video !== undefined ? { videoUrl: video } : {}),
        },
      });
      const state = await this.state(tx, next);
      await this.audit(tx, s, r, "media_" + action, old, {
        videoUrl: state.videoUrl,
        socialImageAssetId: state.socialImageAssetId,
        images: state.images.map((x) => ({
          id: x.id,
          altText: x.altText,
          caption: x.caption,
          credit: x.credit,
          position: x.position,
          hero: x.hero,
        })),
      });
      return { state, cleanup };
    });
    await this.cleanup(result.cleanup);
    return result.state;
  }
  async cleanup(keys: string[]) {
    for (const key of keys) await this.storage.remove(key);
  }
  async removeDraft(tx: Tx, releaseId: string) {
    const rows = await tx.releaseMedia.findMany({
      where: { releaseId },
      include: { asset: true },
    });
    if (
      await tx.versionMedia.count({
        where: { assetId: { in: rows.map((x) => x.assetId) } },
      })
    )
      throw error(
        "asset_in_version",
        "Submitted images cannot be deleted.",
        409,
      );
    await tx.releaseMedia.deleteMany({ where: { releaseId } });
    await tx.mediaAsset.deleteMany({
      where: { id: { in: rows.map((x) => x.assetId) } },
    });
    return rows.flatMap((x) =>
      Object.values(variants(x.asset)).map((v) => v.key),
    );
  }
  async snapshot(
    tx: Tx,
    r: {
      id: string;
      organisationId: string;
      videoUrl: string | null;
      socialImageAssetId: string | null;
    },
  ) {
    const rows = await tx.releaseMedia.findMany({
      where: { releaseId: r.id, organisationId: r.organisationId },
      include: { asset: true },
      orderBy: [{ position: "asc" }, { assetId: "asc" }],
    });
    const fields: Record<string, string> = {};
    for (const row of rows) {
      if (!row.asset.processed)
        fields["media." + row.assetId] =
          "Remove and re-upload this legacy unprocessed image.";
      if (!row.altText.trim())
        fields["media." + row.assetId + ".altText"] =
          "Alt text is required before submission.";
    }
    if (Object.keys(fields).length)
      throw new ReleaseError(400, {
        code: "validation_failed",
        message: "Complete image alt text.",
        fields,
      });
    return {
      videoUrl: r.videoUrl,
      socialImageAssetId:
        r.socialImageAssetId ?? rows.find((x) => x.hero)?.assetId ?? null,
      images: rows.map((x) => ({
        assetId: x.assetId,
        publicId: x.asset.publicId,
        width: variants(x.asset).hero?.width,
        height: variants(x.asset).hero?.height,
        altText: x.altText,
        caption: x.caption,
        credit: x.credit,
        position: x.position,
        hero: x.hero,
      })),
    };
  }
  async file(s: Subject, id: string, variant: string) {
    const asset = await this.db.$transaction(async (tx) => {
      const { org } = await this.clients.own(tx, s);
      return tx.mediaAsset.findFirst({
        where: { id, organisationId: org.id, processed: true },
      });
    });
    const v = asset && variants(asset)[variant];
    if (!v) throw new NotFoundException();
    try {
      return {
        bytes: await this.storage.get(v.key),
        mime: v.mime,
        etag: v.etag,
      };
    } catch {
      throw new NotFoundException();
    }
  }
}
