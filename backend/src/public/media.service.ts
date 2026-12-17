import {createHash} from "node:crypto";
import {cmsRef} from "../releases/format.js";
import {canPublish,pageKey} from "../editorial/content.js";
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma.service.js";
import { Prisma } from "../generated/prisma/client.js";
import { readConfig } from "../config.js";
import { StoragePort } from "../media/storage.js";
import type { Variant } from "../media/media.service.js";
import { videoLink } from "../media/policy.js";
import { visibleReleases } from "./query.js";
import { publicMediaScope } from "./media.scope.js";
type Stored = Record<string, Variant>;
type Entry = {
  kind: "release" | "logo";
  id: string;
  publicId: string;
  variants: Stored;
  releaseId: string;
  metadata: {
    altText?: string;
    caption?: string;
    credit?: string;
    position?: number;
    hero?: boolean;
  };
};
export type PublicImage = {
  publicId: string;
  altText: string;
  caption: string;
  credit: string;
  position: number;
  hero: boolean;
  variants: Record<string, { url: string; width: number; height: number }>;
};
export type PublicReleaseMedia = {
  images: PublicImage[];
  socialImage: string | null;
  videoUrl: string | null;
};
export const emptyMedia = (): PublicReleaseMedia => ({
  images: [],
  socialImage: null,
  videoUrl: null,
});
export function imageDto(row: Entry): PublicImage {
  return {
    publicId: row.publicId,
    altText: row.metadata.altText ?? "",
    caption: row.metadata.caption ?? "",
    credit: row.metadata.credit ?? "",
    position: row.metadata.position ?? 0,
    hero: row.metadata.hero === true,
    variants: Object.fromEntries(
      ["thumb", "hero", "social"]
        .filter((k) => row.variants[k]?.mime === "image/webp")
        .map((k) => [
          k,
          {
            url: "/api/public/media/" + row.publicId + "/" + k,
            width: row.variants[k].width,
            height: row.variants[k].height,
          },
        ]),
    ),
  };
}
@Injectable()
export class PublicMediaService {
  constructor(
    private readonly db: PrismaService,
    private readonly storage: StoragePort,
  ) {}
  private readonly demo = readConfig(process.env).showDemo;
  async releases(ids: string[]) {
    const result = new Map<string, PublicReleaseMedia>();
    if (!ids.length) return result;
    const [rows, versions] = await Promise.all([
      this.db.$queryRaw<
        Entry[]
      >`SELECT * FROM (${publicMediaScope(this.demo)}) media WHERE "releaseId" IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))})`,
      this.db.$queryRaw<
        {
          id: string;
          media: { videoUrl?: string; socialImageAssetId?: string };
        }[]
      >`SELECT v.id,version.snapshot->'media' AS media FROM (${visibleReleases(this.demo)}) v JOIN "ReleaseVersion" version ON version.id=v."publishedVersionId" AND version."releaseId"=v.id AND version."organisationId"=v."organisationId" WHERE v.id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))})`,
    ]);
    for (const id of ids) {
      const entries = rows.filter((r) => r.releaseId === id),
        images = entries
          .map(imageDto)
          .sort(
            (a, b) =>
              a.position - b.position || a.publicId.localeCompare(b.publicId),
          ),
        data = versions.find((v) => v.id === id)?.media;
      let videoUrl: string | null = null;
      try {
        videoUrl = videoLink(data?.videoUrl ?? "");
      } catch {
        /* Invalid legacy values are never rendered as links. */
      }
      const selected = entries.find((r) => r.id === data?.socialImageAssetId);
      result.set(id, {
        images,
        socialImage:
          selected?.publicId ?? images.find((i) => i.hero)?.publicId ?? null,
        videoUrl,
      });
    }
    return result;
  }
  async logo(slug: string) {
    const [row] = await this.db.$queryRaw<
      Entry[]
    >`SELECT * FROM (${publicMediaScope(this.demo)}) media WHERE kind='logo' AND slug=${slug} LIMIT 1`;
    const v = row?.variants.logo;
    if (!row || !v || v.mime !== "image/webp") return null;
    return {
      publicId: row.publicId,
      altText: row.metadata.altText ?? "",
      url: "/api/public/media/" + row.publicId + "/logo",
      width: v.width,
      height: v.height,
    };
  }
  async file(publicId: string, variant: string) {
    if(cmsRef.test(publicId)){
      if(variant!=="hero")return null;
      // Resolve eligibility and bytes in one query, including for If-None-Match.
      const keys=pageKey.options.filter(key=>key!=="settings"&&canPublish(key));
      const [row]=await this.db.$queryRaw<{hero:Uint8Array}[]>`
        SELECT a.hero FROM "CmsAsset" a WHERE a."publicId"=${publicId}
        AND EXISTS (SELECT 1 FROM "CmsPlacement" p JOIN "EditorialDocument" d USING(key,revision)
          WHERE p."assetId"=a.id AND p.key IN (${Prisma.join(keys)}))`;
      if(!row)return null;
      const bytes=Buffer.from(row.hero);
      return {bytes,mime:"image/webp",etag:'"'+createHash("sha256").update(bytes).digest("hex")+'"'};
    }
    if (
      !/^[A-Za-z0-9_-]{22,86}$/.test(publicId) ||
      !["thumb", "hero", "social", "logo"].includes(variant)
    )
      return null;
    const [row] = await this.db.$queryRaw<
      Entry[]
    >`SELECT * FROM (${publicMediaScope(this.demo)}) media WHERE "publicId"=${publicId} LIMIT 1`;
    if (row && (row.kind === "logo") !== (variant === "logo")) return null;
    const v = row?.variants[variant];
    if (!v || v.mime !== "image/webp") return null;
    try {
      return {
        bytes: await this.storage.get(v.key),
        mime: v.mime,
        etag: '"' + v.etag + '"',
      };
    } catch {
      return null;
    }
  }
}
