import { Injectable, NotFoundException, HttpException } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import { PrismaService } from "../prisma.service.js";
import { Prisma, type ReleaseStatus } from "../generated/prisma/client.js";
import { ClientService } from "../client/client.service.js";
import type { Subject } from "../auth/identity.service.js";
import { ReleaseError } from "../releases/errors.js";
import { ShareLimiter, ShareRate } from "./security.js";
import { StoragePort } from "../media/storage.js";
import { variants } from "../media/media.service.js";
import { videoLink, shareLimits } from "../media/policy.js";
export const eligibleShares: ReleaseStatus[] = [
  "Draft",
  "Submitted",
  "ChangesRequested",
  "Resubmitted",
];
export const tokenDigest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
@Injectable()
export class ShareService {
  constructor(
    private readonly db: PrismaService,
    private readonly clients: ClientService,
    private readonly storage: StoragePort,
  ) {}
  private creates = new ShareLimiter();
  private writeBudget(s: Subject) {
    try {
      this.clients.budget(s.userId);
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() === 429)
        throw new ShareRate(60);
      throw error;
    }
  }

  private async scoped(tx: Prisma.TransactionClient, s: Subject, id: string) {
    const { org, m } = await this.clients.own(tx, s);
    const release = await tx.release.findFirst({
      where: { id, organisationId: org.id },
    });
    if (!release) throw new NotFoundException();
    return { release, m, org };
  }
  async list(s: Subject, id: string) {
    return this.db.$transaction(async (tx) => {
      const { release, m } = await this.scoped(tx, s, id);
      const items = await tx.$queryRaw<
        {
          id: string;
          creator: string;
          createdAt: Date;
          expiresAt: Date;
          lastAccessedAt: Date | null;
          status: string;
          canRevoke: boolean;
        }[]
      >`SELECT l.id,u.name AS creator,l."createdAt",l."expiresAt",l."lastAccessedAt",CASE WHEN l."revokedAt" IS NOT NULL THEN 'Revoked' WHEN l."expiresAt"<=clock_timestamp() THEN 'Expired' ELSE 'Active' END AS status,(${m.role === "client_owner"} OR l."createdByUserId"=${s.userId}::uuid) AS "canRevoke" FROM "ReleaseShareLink" l JOIN auth_user u ON u.id=l."createdByUserId" WHERE l."releaseId"=${id}::uuid AND l."organisationId"=${release.organisationId}::uuid ORDER BY l."createdAt" DESC,l.id DESC`;
      return {
        eligible: eligibleShares.includes(release.status),
        active: items.filter((i) => i.status === "Active").length,
        items,
      };
    });
  }
  async create(s: Subject, id: string, hours: number) {
    this.writeBudget(s);
    this.creates.take(s.userId, shareLimits.createsPerHour, 3600000);
    if (!shareLimits.hours.includes(hours)) throw new NotFoundException();
    return this.db.$transaction(async (tx) => {
      const { release } = await this.scoped(tx, s, id);
      if (!eligibleShares.includes(release.status))
        throw new ReleaseError(409, {
          code: "share_not_eligible",
          message: "Share previews are unavailable for this release status.",
        });
      const [count] = await tx.$queryRaw<
        { n: bigint }[]
      >`SELECT count(*) AS n FROM "ReleaseShareLink" WHERE "releaseId"=${id}::uuid AND "revokedAt" IS NULL AND "expiresAt">clock_timestamp()`;
      if (Number(count.n) >= shareLimits.active)
        throw new ReleaseError(409, {
          code: "share_cap_reached",
          message: `${shareLimits.active} active share links already exist. Revoke one before creating another.`,
        });
      const token = randomBytes(32).toString("base64url"),
        hash = tokenDigest(token);
      const [link] = await tx.$queryRaw<
        { id: string; expiresAt: Date }[]
      >`INSERT INTO "ReleaseShareLink"("releaseId","organisationId","tokenHash","createdByUserId","createdAt","expiresAt") VALUES(${id}::uuid,${release.organisationId}::uuid,${hash},${s.userId}::uuid,clock_timestamp(),clock_timestamp()+${hours}*interval '1 hour') RETURNING id,"expiresAt"`;
      await tx.auditEvent.create({
        data: {
          actor: s.userId,
          organisationId: release.organisationId,
          action: "share_link_created",
          object: link.id,
          newValues: { releaseId: id, expiresAt: link.expiresAt.toISOString() },
        },
      });
      return { token, expiresAt: link.expiresAt };
    });
  }
  async revoke(s: Subject, id: string, linkId: string) {
    this.writeBudget(s);
    return this.db.$transaction(async (tx) => {
      const { release, m } = await this.scoped(tx, s, id);
      const link = await tx.releaseShareLink.findFirst({
        where: {
          id: linkId,
          releaseId: id,
          organisationId: release.organisationId,
          ...(m.role === "client_owner" ? {} : { createdByUserId: s.userId }),
        },
      });
      if (!link) throw new NotFoundException();
      if (!link.revokedAt) {
        await tx.$executeRaw`UPDATE "ReleaseShareLink" SET "revokedAt"=clock_timestamp(),"revokedByUserId"=${s.userId}::uuid WHERE id=${linkId}::uuid`;
        await tx.auditEvent.create({
          data: {
            actor: s.userId,
            organisationId: release.organisationId,
            action: "share_link_revoked",
            object: linkId,
            newValues: {
              scope: link.createdByUserId === s.userId ? "own" : "any",
            },
          },
        });
      }
      return { revoked: true };
    });
  }
  private async lookup(token: string) {
    if (
      !/^[A-Za-z0-9_-]{43}$/.test(token) ||
      Buffer.from(token, "base64url").toString("base64url") !== token
    )
      return null;
    const [link] = await this.db.$queryRaw<
      { id: string; releaseId: string; organisationId: string }[]
    >`SELECT l.id,l."releaseId",l."organisationId" FROM "ReleaseShareLink" l JOIN "Release" r ON (r.id,r."organisationId")=(l."releaseId",l."organisationId") JOIN organisation o ON o.id=l."organisationId" WHERE l."tokenHash"=${tokenDigest(token)} AND l."revokedAt" IS NULL AND l."expiresAt">clock_timestamp() AND r.status IN ('Draft','Submitted','Changes Requested','Resubmitted') AND o."verificationStatus"<>'suspended' LIMIT 1`;
    return link ?? null;
  }
  async page(token: string) {
    const link = await this.lookup(token);
    if (!link) return null;
    const r = await this.db.release.findUnique({
      where: { id: link.releaseId },
      include: {
        organisation: true,
        releaseMediaRows: {
          include: { asset: true },
          orderBy: [{ position: "asc" }, { assetId: "asc" }],
        },
      },
    });
    if (!r) return null;
    await this.db
      .$executeRaw`UPDATE "ReleaseShareLink" SET "lastAccessedAt"=clock_timestamp() WHERE id=${link.id}::uuid AND ("lastAccessedAt" IS NULL OR "lastAccessedAt"<clock_timestamp()-${shareLimits.lastAccessIntervalSeconds}*interval '1 second')`;
    let videoUrl: string | null = null;
    try {
      videoUrl = videoLink(r.videoUrl ?? "");
    } catch {
      /* Invalid historical URLs are never rendered. */
    }
    return {
      title: r.title,
      summary: r.summary,
      body: r.body,
      ...(r.bodyRich?{bodyRich:r.bodyRich}:{}),
      byline: r.byline,
      location: r.location,
      company: r.organisation.name,
      media: {
        videoUrl,
        images: r.releaseMediaRows
          .filter((m) => m.asset.processed)
          .map((m) => ({
            publicId: m.asset.publicId!,
            altText: m.altText,
            caption: m.caption,
            credit: m.credit,
            hero: m.hero,
            position: m.position,
            variants: Object.fromEntries(
              Object.entries(variants(m.asset))
                .filter(([key]) => ["thumb", "hero", "social"].includes(key))
                .map(([key, v]) => [
                  key,
                  {
                    url:
                      "/api/preview/" +
                      token +
                      "/media/" +
                      m.asset.publicId +
                      "/" +
                      key,
                    width: v.width,
                    height: v.height,
                  },
                ]),
            ),
          })),
      },
    };
  }
  async media(token: string, ref: string, variant: string) {
    if (
      !/^[A-Za-z0-9_-]{22,86}$/.test(ref) ||
      !["thumb", "hero", "social"].includes(variant)
    )
      return null;
    const link = await this.lookup(token);
    if (!link) return null;
    const item = await this.db.releaseMedia.findFirst({
      where: {
        releaseId: link.releaseId,
        organisationId: link.organisationId,
        asset: { publicId: ref, processed: true },
      },
      include: { asset: true },
    });
    const v = item && variants(item.asset)[variant];
    if (!v || v.mime !== "image/webp") return null;
    try {
      return { bytes: await this.storage.get(v.key), mime: v.mime };
    } catch {
      return null;
    }
  }
}
