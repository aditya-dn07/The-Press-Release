import { cleanRich, countText, extract, withoutImages } from "./format.js";
import { checkImages, projected } from "./rich-input.js";
import { releaseBudget } from "./budget.js";
import { MediaService } from "../media/media.service.js";
import { Injectable, NotFoundException } from "@nestjs/common";
import { allocateSlug, followsHeadline, releaseId } from "./links.js";
import { PrismaService } from "../prisma.service.js";
import { Prisma, type Release } from "../generated/prisma/client.js";
import type { Subject } from "../auth/identity.service.js";
import { ClientService } from "../client/client.service.js";
import { ClientNotifications } from "../client/notifications.service.js";
import { allowsClientRelease } from "../organisations/release-policy.js";
import { allows, editable, type Status } from "./state.js";
import {
  limits,
  wordCount,
  aucklandToUtc,
  declarationVersion,
  declarations,
} from "./format.js";
import { ReleaseError } from "./errors.js";
import { effectivePlan, ensureLaunch } from "./entitlements.js";
import { type Patch, listInput, patchFields } from "./contracts.js";
type Tx = Prisma.TransactionClient;
const joins = {
  releaseIndustryRows: true,
  releaseRegionRows: true,
  releaseCityRows: true,
  releaseTopicRows: true,
  releaseTagRows: { include: { tag: true } },
  releaseVersionRows: {
    select: { number: true, submittedAt: true },
    orderBy: { number: "desc" as const },
  },
};
type Row = Prisma.ReleaseGetPayload<{ include: typeof joins }>;
const fail = (
  code: string,
  message: string,
  status = 400,
  fields?: Record<string, string>,
) => new ReleaseError(status, { code, message, fields });
@Injectable()
export class ReleaseService {
  constructor(
    private readonly db: PrismaService,
    private readonly clients: ClientService,
    private readonly notifications: ClientNotifications,
    private readonly media: MediaService,
  ) {}
  private budget(user: string, submission = false) {
    releaseBudget(user, submission);
  }
  private async scoped(tx: Tx, s: Subject, id: string, owner = false) {
    const { org, m } = await this.clients.own(tx, s, owner);
    id = await releaseId(tx, id, org.id);
    const row = await tx.release.findFirst({
      where: { id, organisationId: org.id },
      include: joins,
    });
    if (!row) throw new NotFoundException();
    if (!allowsClientRelease(m.role, "release.preview", org.verificationStatus))
      throw new NotFoundException();
    return { org, m, row };
  }
  private dto(r: Row) {
    return {
      id: r.id,
      title: r.title,
      slug: r.slug,
      summary: r.summary ?? "",
      body: r.body ?? "",
      ...(r.bodyRich?{bodyRich:r.bodyRich,contentFormat:r.contentFormat}:{}),
      ...(r.boilerplateRich?{boilerplateRich:r.boilerplateRich}:{}),
      byline: r.byline ?? "",
      location: r.location ?? "",
      seoTitle: r.seoTitle ?? "",
      seoDescription: r.seoDescription ?? "",
      boilerplate: r.boilerplate,
      contactId: r.selectedContactId,
      requestedAt: r.requestedAt,
      status: r.status,
      revision: r.revision,
      slugLocked: !!r.firstSubmittedAt || !!r.releaseVersionRows.length,
      industries: r.releaseIndustryRows.map((x) => x.industryId),
      region: r.releaseRegionRows[0]?.regionId ?? null,
      city: r.releaseCityRows[0]?.cityId ?? null,
      topics: r.releaseTopicRows.map((x) => x.topicId),
      tags: r.releaseTagRows.map((x) => x.tag.slug),
      versions: r.releaseVersionRows,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }
  private checkRevision(r: Row, revision: number) {
    if (r.revision !== revision)
      throw new ReleaseError(409, {
        code: "stale_revision",
        message:
          "Another member saved this draft. Your text has not been overwritten.",
        current: this.dto(r),
      });
  }
  private async audit(
    tx: Tx,
    s: Subject,
    action: string,
    r: Release,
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
  private tracked(r: Row) {
    return {
      title: r.title,
      slug: r.slug,
      status: r.status,
      industries: r.releaseIndustryRows.map((x) => x.industryId),
      region: r.releaseRegionRows[0]?.regionId ?? null,
      city: r.releaseCityRows[0]?.cityId ?? null,
      topics: r.releaseTopicRows.map((x) => x.topicId),
      tags: r.releaseTagRows.map((x) => x.tag.slug),
      requestedAt: r.requestedAt?.toISOString() ?? null,
    };
  }
  entitlements(s: Subject) {
    return this.db.$transaction(async (tx) => {
      const {org}=await this.clients.own(tx, s);
      return effectivePlan(tx,org.id);
    });
  }
  options(s: Subject) {
    return this.db.$transaction(async (tx) => {
      await this.clients.own(tx, s);
      return {
        industries: await tx.industry.findMany({where:{active:true},
          select: { id: true, slug: true, name: true },
          orderBy: [{sortOrder:"asc"},{ name: "asc" }],
        }),
        regions: await tx.region.findMany({
          where: { country: "NZ",active:true },
          select: { id: true, slug: true, name: true },
          orderBy: [{sortOrder:"asc"},{ name: "asc" }],
        }),
        cities: await tx.city.findMany({
          where: { active:true,region: { country: "NZ",active:true } },
          select: { id: true, slug: true, name: true, regionId: true },
          orderBy: [{sortOrder:"asc"},{ name: "asc" }],
        }),
        topics: await tx.topic.findMany({where:{active:true},
          select: { id: true, slug: true, name: true },
          orderBy: [{sortOrder:"asc"},{ name: "asc" }],
        }),
        tags:await tx.tag.findMany({where:{active:true,managed:true},select:{slug:true,name:true},orderBy:[{sortOrder:"asc"},{name:"asc"}]}),
        declarations,
        declarationVersion,
      };
    });
  }
  get(s: Subject, id: string) {
    return this.db.$transaction(async (tx) => {
      const { row, org, m } = await this.scoped(tx, s, id);
      return {
        ...this.dto(row),
        company: org.name,
        role: m.role,
        organisationStatus: org.verificationStatus,
        reviews: await tx.reviewRecord.findMany({where:{releaseId:row.id,organisationId:org.id,decision:{in:['approve','changes','reject','client_response']}},orderBy:{createdAt:'asc'},select:{id:true,decision:true,comment:true,suggestion:true,createdAt:true,version:{select:{number:true}}}}),
      };
    });
  }
  async list(s: Subject, input: unknown) {
    const parsed = listInput.safeParse(input);
    if (!parsed.success)
      throw fail("invalid_request", "Invalid release filters.");
    const f = parsed.data;
    let cursor: { createdAt: Date; id: string } | undefined;
    if (f.page) {
      try {
        const v = JSON.parse(Buffer.from(f.page, "base64url").toString());
        if (
          !Array.isArray(v) ||
          v.length !== 2 ||
          typeof v[0] !== "string" ||
          !Number.isFinite(Date.parse(v[0])) ||
          !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v[1])
        )
          throw Error();
        cursor = { createdAt: new Date(v[0]), id: v[1] };
      } catch {
        throw fail("invalid_request", "Invalid page.");
      }
    }
    return this.db.$transaction(async (tx) => {
      const { org, m } = await this.clients.own(tx, s);
      if (
        cursor &&
        !(await tx.release.findFirst({
          where: { id: cursor.id, organisationId: org.id },
        }))
      )
        throw new NotFoundException();
      const rows = await tx.release.findMany({
        ...(cursor ? { cursor: { id: cursor.id }, skip: 1 } : {}),
        where: {
          organisationId: org.id,
          ...(f.status ? { status: f.status } : {}),
          ...(f.q ? { title: { contains: f.q, mode: "insensitive" } } : {}),
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 13,
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          revision: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      const items = rows.slice(0, 12),
        last = items.at(-1);
      return {
        items,
        next:
          rows.length > 12 && last
            ? Buffer.from(
                JSON.stringify([last.createdAt.toISOString(), last.id]),
              ).toString("base64url")
            : null,
        role: m.role,
      };
    });
  }
  private async capacity(tx: Tx, organisationId: string) {
    await ensureLaunch(tx, organisationId);
    if (
      (await tx.release.count({
        where: {
          organisationId,
          status: { in: ["Draft", "ChangesRequested"] },
        },
      })) >= limits.drafts
    )
      throw fail(
        "draft_limit",
        "The placeholder draft limit has been reached.",
        409,
      );
  }
  async create(s: Subject) {
    this.budget(s.userId);
    return this.db.$transaction(async (tx) => {
      const { org, m } = await this.clients.own(tx, s);
      if (
        !allowsClientRelease(m.role, "release.create", org.verificationStatus)
      )
        throw new NotFoundException();
      await this.capacity(tx, org.id);
      const r = await tx.release.create({
        data: {
          organisationId: org.id,
          title: "",
          slug: await allocateSlug(tx, org.name, ""),
          language: "en-NZ",
          boilerplate: org.boilerplate,
          boilerplateRich: org.boilerplateRich ?? Prisma.DbNull,
        },
        include: joins,
      });
      await this.audit(tx, s, "release_created", r, {}, this.tracked(r));
      return this.dto(r);
    });
  }
  private async classification(tx: Tx, orgId: string, p: Patch) {
    for (const [values, model] of [
      [p.industries, "industry"],
      [p.topics, "topic"],
    ] as const) {
      if (values && new Set(values).size !== values.length)
        throw fail("invalid_taxonomy", "Duplicate classification.");
      if (values)
        for (const id of values) {
          const row =
            model === "industry"
              ? await tx.industry.findUnique({ where: { id } })
              : await tx.topic.findUnique({ where: { id } });
          if (!row?.active)
            throw fail("invalid_taxonomy", "Select a valid classification.");
        }
    }
    if (
      p.region &&
      !(await tx.region.findFirst({ where: { id: p.region, country: "NZ", active:true } }))
    )
      throw fail("invalid_taxonomy", "Select a valid NZ region.");
    if (
      p.city &&
      (!p.region ||
        !(await tx.city.findFirst({
          where: { id: p.city, regionId: p.region, active:true },
        })))
    )
      throw fail("invalid_taxonomy", "Select a city in the selected region.");
    if (
      p.contactId &&
      !(await tx.clientContact.findFirst({
        where: { id: p.contactId, organisationId: orgId },
      }))
    )
      throw new NotFoundException();
  }
  async patch(s: Subject, id: string, p: Patch & { revision: number }) {
    this.budget(s.userId);
    return this.db.$transaction(async (tx) => {
      const { row: r, org } = await this.scoped(tx, s, id);
      this.checkRevision(r, p.revision);
      if (!editable(r.status))
        throw fail("release_locked", "This release is locked.", 409);
      if (
        p.slug !== undefined &&
        p.slug !== r.slug &&
        (r.firstSubmittedAt || r.releaseVersionRows.length)
      )
        throw fail(
          "slug_locked",
          "The slug is locked after first submission.",
          409,
        );
      await this.classification(tx, org.id, {
        ...p,
        region:
          p.region === undefined
            ? (r.releaseRegionRows[0]?.regionId ?? null)
            : p.region,
        city:
          p.city === undefined
            ? (r.releaseCityRows[0]?.cityId ?? null)
            : p.city,
      });
      const {
        industries,
        region,
        city,
        topics,
        tags,
        contactId,
        requestedLocal,
        revision,
        ...fields
      } = p;
      void revision;
      if(fields.bodyRich)await checkImages(tx,r,fields.bodyRich);
      let slug = fields.slug;
      if (slug && slug !== r.slug) {
        slug = await allocateSlug(tx, org.name, p.title ?? r.title, r, slug);
      } else if (p.title && p.title !== r.title && !r.firstSubmittedAt && !r.releaseVersionRows.length &&
        followsHeadline(org.name, r.title, r.slug)) {
        slug = await allocateSlug(tx, org.name, p.title, r);
      }
      await tx.release.update({
        where: { id },
        data: {
          ...fields,
          ...projected(fields),
          ...(slug ? { slug } : {}),
          revision: { increment: 1 },
          ...(contactId !== undefined ? { selectedContactId: contactId } : {}),
          ...(requestedLocal !== undefined
            ? {
                requestedAt: requestedLocal
                  ? new Date(aucklandToUtc(requestedLocal))
                  : null,
              }
            : {}),
        },
      });
      const owner = { releaseId: id, organisationId: org.id };
      if (industries !== undefined) {
        await tx.releaseIndustry.deleteMany({ where: { releaseId: id } });
        await tx.releaseIndustry.createMany({
          data: industries.map((industryId) => ({ ...owner, industryId })),
        });
      }
      if (region !== undefined) {
        await tx.releaseRegion.deleteMany({ where: { releaseId: id } });
        if (region)
          await tx.releaseRegion.create({
            data: { ...owner, regionId: region },
          });
      }
      if (city !== undefined) {
        await tx.releaseCity.deleteMany({ where: { releaseId: id } });
        if (city)
          await tx.releaseCity.create({ data: { ...owner, cityId: city } });
      }
      if (topics !== undefined) {
        await tx.releaseTopic.deleteMany({ where: { releaseId: id } });
        await tx.releaseTopic.createMany({
          data: topics.map((topicId) => ({ ...owner, topicId })),
        });
      }
      if (tags !== undefined) {
        await tx.releaseTag.deleteMany({ where: { releaseId: id } });
        for (const slug of new Set(tags.filter(Boolean))) {
          await tx.tag.createMany({
            data: [{ slug, name: slug }],
            skipDuplicates: true,
          });
          const tag = await tx.tag.findUniqueOrThrow({ where: { slug } });
          if(!tag.active)throw fail("invalid_taxonomy","This tag is hidden.");
          await tx.releaseTag.create({ data: { ...owner, tagId: tag.id } });
        }
      }
      const updated = await tx.release.findUniqueOrThrow({
        where: { id },
        include: joins,
      });
      await this.audit(
        tx,
        s,
        "release_saved",
        r,
        this.tracked(r),
        this.tracked(updated),
      );
      return this.dto(updated);
    });
  }
  async duplicate(s: Subject, id: string) {
    this.budget(s.userId);
    return this.db.$transaction(async (tx) => {
      const { row: r, org } = await this.scoped(tx, s, id);
      await this.capacity(tx, org.id);
      const rich=r.bodyRich?withoutImages(cleanRich(r.bodyRich,"story",limits.bodyCharacters)):null;
      const copy = await tx.release.create({
        data: {
          organisationId: org.id,
          title: r.title,
          slug: await allocateSlug(tx, org.name, r.title),
          summary: r.summary,
          body: rich?extract(rich):r.body,
          bodyRich: rich??Prisma.DbNull,
          contentFormat: rich?1:0,
          boilerplateRich: r.boilerplateRich??Prisma.DbNull,
          language: "en-NZ",
          byline: r.byline,
          location: r.location,
          seoTitle: r.seoTitle,
          seoDescription: r.seoDescription,
          boilerplate: r.boilerplate,
          selectedContactId: r.selectedContactId,
          requestedAt: r.requestedAt,
          videoUrl: r.videoUrl,
        },
      });
      const owner = { releaseId: copy.id, organisationId: org.id };
      await tx.releaseIndustry.createMany({
        data: r.releaseIndustryRows.map((x) => ({
          ...owner,
          industryId: x.industryId,
        })),
      });
      await tx.releaseRegion.createMany({
        data: r.releaseRegionRows.map((x) => ({
          ...owner,
          regionId: x.regionId,
        })),
      });
      await tx.releaseCity.createMany({
        data: r.releaseCityRows.map((x) => ({ ...owner, cityId: x.cityId })),
      });
      await tx.releaseTopic.createMany({
        data: r.releaseTopicRows.map((x) => ({ ...owner, topicId: x.topicId })),
      });
      await tx.releaseTag.createMany({
        data: r.releaseTagRows.map((x) => ({ ...owner, tagId: x.tagId })),
      });
      const copied = await tx.release.findUniqueOrThrow({
        where: { id: copy.id },
        include: joins,
      });
      await this.audit(
        tx,
        s,
        "release_duplicated",
        copy,
        {},
        { ...this.tracked(copied), source: id },
      );
      return this.dto(copied);
    });
  }
  async remove(s: Subject, id: string, revision: number) {
    this.budget(s.userId);
    const removed = await this.db.$transaction(async (tx) => {
      const { row: r } = await this.scoped(tx, s, id, true);
      this.checkRevision(r, revision);
      if (
        r.status !== "Draft" ||
        r.firstSubmittedAt ||
        r.releaseVersionRows.length
      )
        throw fail(
          "delete_refused",
          "Only never-submitted drafts may be deleted.",
          409,
        );
      await this.audit(tx, s, "release_deleted", r, this.tracked(r), {});
      await tx.releaseIndustry.deleteMany({ where: { releaseId: id } });
      await tx.releaseRegion.deleteMany({ where: { releaseId: id } });
      await tx.releaseCity.deleteMany({ where: { releaseId: id } });
      await tx.releaseTopic.deleteMany({ where: { releaseId: id } });
      await tx.releaseTag.deleteMany({ where: { releaseId: id } });
      const cleanup = await this.media.removeDraft(tx, id);
      await tx.release.delete({ where: { id } });
      return cleanup;
    });
    await this.media.cleanup(removed);
    return { deleted: true };
  }
  async transition(
    s: Subject,
    id: string,
    revision: number,
    action: "submit" | "recall" | "resubmit",
    accepted?: boolean[],
  ) {
    if (
      action !== "recall" &&
      (accepted?.length !== 4 || !accepted.every((v) => v === true))
    )
      throw fail(
        "validation_failed",
        "All four declarations are required.",
        400,
        { declarations: "Accept every declaration." },
      );
    this.budget(s.userId, action !== "recall");
    const result = await this.db.$transaction(async (tx) => {
      const { row: r, org } = await this.scoped(tx, s, id, true);
      this.checkRevision(r, revision);
      const next: Status =
        action === "recall"
          ? "Draft"
          : action === "resubmit"
            ? "Resubmitted"
            : "Submitted";
      if (!allows("client", r.status, next))
        throw fail(
          "invalid_transition",
          "This action is unavailable in the current status.",
          409,
        );
      if (action === "recall") await this.capacity(tx, org.id);
      if (action !== "recall") {
        if (org.verificationStatus !== "verified")
          throw fail(
            "organisation_not_verified",
            "Only Verified organisations can submit.",
            403,
          );
        const plan=await ensureLaunch(tx, org.id);
        const saved = this.dto(r);
        const checked = patchFields.safeParse({
          title: saved.title,
          summary: saved.summary,
          ...(saved.bodyRich?{bodyRich:saved.bodyRich}:{body:saved.body}),
          byline: saved.byline,
          location: saved.location,
          seoTitle: saved.seoTitle,
          seoDescription: saved.seoDescription,
          ...(saved.boilerplateRich?{boilerplateRich:saved.boilerplateRich}:{boilerplate:saved.boilerplate}),
          slug: saved.slug,
          industries: saved.industries,
          region: saved.region,
          city: saved.city,
          topics: saved.topics,
          tags: saved.tags,
          contactId: saved.contactId,
        });
        const fields: Record<string, string> = checked.success
          ? {}
          : Object.fromEntries(
              checked.error.issues.map((i) => [i.path.join("."), i.message]),
            );
        if (!r.title.trim()) fields.title = "Headline is required.";
        const rich=checked.success?checked.data.bodyRich:undefined;
        if(rich)await checkImages(tx,r,rich);
        const words = rich ? countText(extract(rich)) : wordCount(r.body ?? "");
        if (words < limits.bodyMin || words > limits.bodyMax)
          fields.body = "Body must contain 50 to 800 words.";
        if (
          !r.releaseIndustryRows.length ||
          r.releaseIndustryRows.length > limits.industries
        )
          fields.industries = "Choose one to three industries.";
        if (r.releaseRegionRows.length !== 1)
          fields.region = "Choose one NZ region.";
        const contact = r.selectedContactId
          ? await tx.clientContact.findFirst({
              where: { id: r.selectedContactId, organisationId: org.id },
            })
          : null;
        if (!contact) fields.contactId = "Select one current company contact.";
        if (r.requestedAt && r.requestedAt <= new Date())
          fields.requestedLocal =
            "Requested release time must be in the future.";
        if (Object.keys(fields).length)
          throw fail(
            "validation_failed",
            "Complete the required release fields.",
            400,
            fields,
          );
        if (
          (await tx.releaseVersion.count({
            where: {
              organisationId: org.id,
              submittedAt: { gte: new Date(Date.now() - 86400000) },
            },
          })) >= plan.limits.submissions
        )
          throw fail(
            "submission_limit",
            "The submission limit for this rolling 24-hour period has been reached.",
            409,
          );
        const number = (r.releaseVersionRows[0]?.number ?? 0) + 1,
          content = this.dto(r);
        await this.classification(tx,org.id,{industries:content.industries,topics:content.topics,region:content.region,city:content.city});
        if(r.releaseTagRows.some(link=>!link.tag.active))throw fail("invalid_taxonomy","Remove hidden tags before submitting.");
        const media = await this.media.snapshot(tx, r);
        const version = await tx.releaseVersion.create({
          data: {
            organisationId: org.id,
            releaseId: id,
            number,
            submittedById: s.userId,
            snapshot: JSON.parse(
              JSON.stringify({
                media,
                content: {
                  title: content.title,
                  summary: content.summary,
                  body: rich?extract(rich):content.body,
                  ...(rich?{bodyRich:rich,contentFormat:1}:{}),
                  byline: content.byline,
                  location: content.location,
                  language: "en-NZ",
                  type: "press release",
                },
                taxonomy: {
                  industries: content.industries,
                  region: content.region,
                  city: content.city,
                  topics: content.topics,
                  tags: content.tags,
                },
                seo: {
                  title: content.seoTitle,
                  description: content.seoDescription,
                },
                slug: r.slug,
                requestedAt: r.requestedAt,
                contact: {
                  name: contact!.name,
                  role: contact!.role,
                  email: contact!.email,
                  phone: contact!.phone,
                },
                boilerplate: r.boilerplate,
                ...(r.boilerplateRich?{boilerplateRich:r.boilerplateRich}:{}),
                declaration: {
                  version: declarationVersion,
                  user: s.userId,
                  timestamp: new Date().toISOString(),
                  releaseVersion: number,
                  accepted: [true, true, true, true],
                },
              }),
            ),
          },
        });
        await tx.versionMedia.createMany({
          data: media.images.map((image) => ({
            organisationId: org.id,
            releaseId: id,
            versionId: version.id,
            assetId: image.assetId,
          })),
        });
      }
      const updated = await tx.release.update({
        where: { id },
        data: {
          status: next,
          revision: { increment: 1 },
          ...(action !== "recall" && !r.firstSubmittedAt
            ? { firstSubmittedAt: new Date() }
            : {}),
        },
        include: joins,
      });
      const event =
        action === "recall"
          ? "release_recalled"
          : action === "resubmit"
            ? "release_resubmitted"
            : "release_submitted";
      await this.audit(tx, s, event, r, this.tracked(r), this.tracked(updated));
      await this.notifications.queue(tx, org.id, event, r.title);
      return { org: org.id, row: this.dto(updated) };
    });
    await this.notifications.flush(result.org);
    return result.row;
  }
}
