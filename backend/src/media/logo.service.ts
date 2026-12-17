import { effectivePlan } from "../releases/entitlements.js";
import { Injectable, NotFoundException } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import { PrismaService } from "../prisma.service.js";
import type { Subject } from "../auth/identity.service.js";
import { ClientService } from "../client/client.service.js";
import { MediaService, variants, type Variant } from "./media.service.js";
import { StoragePort } from "./storage.js";
import { processImage } from "./process.js";
import {
  mediaLimits,
  rightsVersion,
  rightsWording,
  uploadLimit,
} from "./policy.js";
import { ReleaseError } from "../releases/errors.js";
import type { Prisma } from "../generated/prisma/client.js";
@Injectable()
export class LogoService {
  constructor(
    private readonly db: PrismaService,
    private readonly clients: ClientService,
    private readonly media: MediaService,
    private readonly storage: StoragePort,
  ) {}
  private async state(tx: Prisma.TransactionClient, s: Subject) {
    const { org } = await this.clients.own(tx, s),
      asset = org.logoAssetId
        ? await tx.mediaAsset.findFirst({
            where: {
              id: org.logoAssetId,
              organisationId: org.id,
              processed: true,
            },
          })
        : null,
      v = asset && variants(asset).logo;
    return {
      logo:
        asset && v
          ? {
              id: asset.id,
              altText: org.name + " logo",
              url: "/api/client/media/" + asset.id + "/logo",
              width: v.width,
              height: v.height,
            }
          : null,
      usage: await this.media.usage(tx, org.id),
      limits: { ...mediaLimits, fileBytes: uploadLimit() },
      rightsVersion,
      rightsWording,
    };
  }
  get(s: Subject) {
    return this.db.$transaction((tx) => this.state(tx, s));
  }
  async upload(s: Subject, read: () => Promise<{ bytes: Buffer }>) {
    this.media.budget(s, true);
    await this.db.$transaction((tx) => this.clients.own(tx, s, true));
    const input = await read();
    let processed: Awaited<ReturnType<typeof processImage>>;
    try {
      processed = await processImage(input.bytes, "logo");
    } catch {
      throw new ReleaseError(400, {
        code: "invalid_image",
        message:
          "Use a valid static JPEG, PNG or WebP logo, at least 128 by 128 pixels.",
      });
    }
    const keys: string[] = [];
    let committed = false;
    try {
      const result = await this.db.$transaction(async (tx) => {
        const { org } = await this.clients.own(tx, s, true),
          old = org.logoAssetId
            ? await tx.mediaAsset.findFirst({
                where: { id: org.logoAssetId, organisationId: org.id },
              })
            : null;
        if (
          old &&
          ((await tx.versionMedia.count({ where: { assetId: old.id } })) ||
            (await tx.releaseMedia.count({ where: { assetId: old.id } })))
        )
          throw new ReleaseError(409, {
            code: "logo_in_use",
            message: "The existing asset requires staff assistance.",
          });
        const usage = await this.media.usage(tx, org.id),
          size = processed.variants.logo.bytes.length;
        if (
          usage.assets + (old ? 0 : 1) > mediaLimits.assets ||
          usage.storageBytes - Number(old?.sizeBytes ?? 0) + size >
            (await effectivePlan(tx,org.id)).media.storageBytes
        )
          throw new ReleaseError(409, {
            code: "media_limit",
            message: "The placeholder media allowance has been reached.",
          });
        const v = processed.variants.logo,
          saved = await this.storage.put(v.bytes, v.mime);
        keys.push(saved.key);
        const stored: Record<string, Variant> = {
          logo: {
            key: saved.key,
            mime: v.mime,
            width: v.width,
            height: v.height,
            size: saved.size,
            etag: createHash("sha256").update(v.bytes).digest("hex"),
          },
        };
        const asset = await tx.mediaAsset.create({
          data: {
            organisationId: org.id,
            uploaderId: s.userId,
            storageKey: saved.key,
            mimeType: v.mime,
            sizeBytes: BigInt(size),
            width: processed.width,
            height: processed.height,
            altText: org.name + " logo",
            rightsDeclaration: rightsVersion,
            rightsAcceptedAt: new Date(),
            processed: true,
            isDemo: org.isDemo,
            publicId: randomBytes(24).toString("base64url"),
            variants: stored,
          },
        });
        await tx.organisation.update({
          where: { id: org.id },
          data: { logoAssetId: asset.id },
        });
        if (old) await tx.mediaAsset.delete({ where: { id: old.id } });
        await tx.auditEvent.create({
          data: {
            actor: s.userId,
            organisationId: org.id,
            object: org.id,
            action: "organisation_logo_changed",
            oldValues: { assetId: old?.id ?? null },
            newValues: { assetId: asset.id, rightsVersion, sizeBytes: size },
          },
        });
        return {
          state: await this.state(tx, s),
          cleanup: old ? Object.values(variants(old)).map((v) => v.key) : [],
        };
      });
      committed = true;
      await this.media.cleanup(result.cleanup);
      return result.state;
    } catch (e) {
      if (!committed) await this.media.cleanup(keys);
      throw e;
    }
  }
  async remove(s: Subject) {
    this.media.budget(s);
    const result = await this.db.$transaction(async (tx) => {
      const { org } = await this.clients.own(tx, s, true),
        asset = org.logoAssetId
          ? await tx.mediaAsset.findFirst({
              where: { id: org.logoAssetId, organisationId: org.id },
            })
          : null;
      if (org.logoAssetId && !asset) throw new NotFoundException();
      await tx.organisation.update({
        where: { id: org.id },
        data: { logoAssetId: null },
      });
      if (asset) {
        await tx.mediaAsset.delete({ where: { id: asset.id } });
        await tx.auditEvent.create({
          data: {
            actor: s.userId,
            organisationId: org.id,
            object: org.id,
            action: "organisation_logo_removed",
            oldValues: { assetId: asset.id },
            newValues: { assetId: null },
          },
        });
      }
      return {
        state: await this.state(tx, s),
        cleanup: asset ? Object.values(variants(asset)).map((v) => v.key) : [],
      };
    });
    await this.media.cleanup(result.cleanup);
    return result.state;
  }
}
