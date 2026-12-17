import { revokeMemberShares } from '../shares/revoke.js';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { PrismaService } from "../prisma.service.js";
import { extract, type Rich } from "../releases/format.js";
import { Prisma, type Organisation } from "../generated/prisma/client.js";
import { PermissionService } from "../permissions/permission.service.js";
import type { Subject } from "../auth/identity.service.js";
import { ClientNotifications } from "./notifications.service.js";
import {
  profileInput,
  newsroomInput,
  contactInput,
  verificationInput,
  reserved,
  clientMemberLimit,
} from "./contracts.js";
type Tx = Prisma.TransactionClient;
function profile(o: Organisation) {
  return {
    name: o.name,
    legalName: o.legalName,
    website: o.website,
    industry: o.industrySlug,
    region: o.regionSlug,
    verificationStatus: o.verificationStatus,
    slug: o.slug,
  };
}
@Injectable()
export class ClientService {
  constructor(
    private readonly db: PrismaService,
    private readonly permissions: PermissionService,
    private readonly notifications: ClientNotifications,
  ) {
    clientMemberLimit();
  }
  private readonly writes = new Map<string, { until: number; n: number }>();
  budget(userId: string, activation = false) {
    const key = (activation ? "activation:" : "write:") + userId,
      now = Date.now();
    for (const [k, v] of this.writes) if (v.until <= now) this.writes.delete(k);
    const b = this.writes.get(key) ?? {
      until: now + (activation ? 3600000 : 60000),
      n: 0,
    };
    this.writes.set(key, b);
    if (++b.n > (activation ? 3 : 30))
      throw new HttpException("Rate limited", 429);
  }
  async options() {
    return {
      industries: await this.db.industry.findMany({where:{active:true},
        select: { slug: true, name: true },
        orderBy: [{ sortOrder:"asc" },{ name: "asc" }],
      }),
      regions: await this.db.region.findMany({
        where: { country: "NZ", active:true },
        select: { slug: true, name: true },
        orderBy: [{ sortOrder:"asc" },{ name: "asc" }],
      }),
    };
  }
  async context(s: Subject) {
    const rows = await this.db.organisationMembership.findMany({
      where: { userId: s.userId, revokedAt: null },
      include: { organisation: true },
    });
    if (!rows.length) return { member: false };
    if (rows.length !== 1) throw new ConflictException();
    const r = rows[0];
    return {
      member: true,
      role: r.role,
      name: r.organisation.name,
      slug: r.organisation.slug,
      status: r.organisation.verificationStatus,
    };
  }
  async own(tx: Tx, s: Subject, owner = false, allowSuspended = false) {
    await this.permissions.lockActor(tx, s);
    const memberships = await tx.organisationMembership.findMany({
      where: { userId: s.userId, revokedAt: null },
    });
    if (memberships.length !== 1) throw new NotFoundException();
    const m = memberships[0];
    await tx.$queryRaw`SELECT id FROM organisation WHERE id=${m.organisationId}::uuid FOR UPDATE`;
    const current = await tx.organisationMembership.findUnique({
      where: {
        organisationId_userId: {
          organisationId: m.organisationId,
          userId: s.userId,
        },
      },
    });
    if (!current || current.revokedAt) throw new NotFoundException();
    const org = await tx.organisation.findUniqueOrThrow({
      where: { id: m.organisationId },
    });
    if (
      (owner && m.role !== "client_owner") ||
      (!allowSuspended && org.verificationStatus === "suspended")
    )
      throw new ForbiddenException();
    return { org, m };
  }
  private mutate<T>(
    s: Subject,
    owner: boolean,
    fn: (tx: Tx, org: Organisation) => Promise<T>,
  ) {
    this.budget(s.userId);
    return this.db.$transaction(async (tx) => {
      const { org } = await this.own(tx, s, owner);
      return fn(tx, org);
    });
  }
  async organisation(s: Subject) {
    return this.db.$transaction(async (tx) =>
      profile((await this.own(tx, s, true)).org),
    );
  }
  async taxonomy(
    tx: Tx,
    p: { industry: string | null; region: string | null },
  ) {
    if (
      p.industry &&
      !(await tx.$queryRaw<{id:string}[]>`SELECT id FROM "Industry" WHERE active AND slug=${p.industry} FOR KEY SHARE`).length
    )
      throw new NotFoundException();
    if (
      p.region &&
      !(await tx.$queryRaw<{id:string}[]>`SELECT id FROM "Region" WHERE active AND country='NZ' AND slug=${p.region} FOR KEY SHARE`).length
    )
      throw new NotFoundException();
  }
  async updateProfile(
    s: Subject,
    p: z.infer<typeof profileInput>,
    confirm: boolean,
  ) {
    const orgId = await this.mutate(s, true, async (tx, org) => {
      await this.taxonomy(tx, p);
      const sensitive =
        p.name !== org.name ||
        p.legalName !== org.legalName ||
        p.website !== org.website;
      if (sensitive && org.verificationStatus === "verified" && !confirm)
        throw new ConflictException();
      const updated = await tx.organisation.update({
        where: { id: org.id },
        data: {
          name: p.name,
          legalName: p.legalName,
          website: p.website,
          industrySlug: p.industry,
          regionSlug: p.region,
          ...(sensitive && org.verificationStatus === "verified"
            ? { verificationStatus: "pending_verification" as const }
            : {}),
        },
      });
      if (sensitive && org.verificationStatus === "verified")
        await this.pending(tx, org, s, "Profile identity fields changed");
      await tx.auditEvent.create({
        data: {
          action: "organisation_profile_changed",
          actor: s.userId,
          organisationId: org.id,
          object: org.id,
          oldValues: profile(org),
          newValues: profile(updated),
        },
      });
      return org.id;
    });
    await this.notifications.flush(orgId);
  }
  private async pending(tx: Tx, org: Organisation, s: Subject, note: string) {
    await tx.organisationVerificationDecision.create({
      data: {
        organisationId: org.id,
        reviewerId: s.userId,
        previousStatus: org.verificationStatus,
        status: "pending_verification",
        evidenceNote: note,
      },
    });
    await this.notifications.queue(tx, org.id, "verification_requested");
  }
  async requestVerification(s: Subject, p: z.infer<typeof verificationInput>) {
    const orgId = await this.mutate(s, true, async (tx, org) => {
      if (!["unverified", "denied"].includes(org.verificationStatus))
        throw new ConflictException();
      const since = new Date(Date.now() - 86400000);
      if (
        (await tx.auditEvent.count({
          where: {
            organisationId: org.id,
            action: "organisation_verification_requested",
            createdAt: { gte: since },
          },
        })) >= 3
      )
        throw new HttpException("Rate limited", 429);
      await tx.organisation.update({
        where: { id: org.id },
        data: { verificationStatus: "pending_verification" },
      });
      await this.pending(tx, org, s, p.statement);
      await tx.auditEvent.create({
        data: {
          action: "organisation_verification_requested",
          actor: s.userId,
          organisationId: org.id,
          object: org.id,
          oldValues: { status: org.verificationStatus },
          newValues: {
            status: "pending_verification",
            statement: p.statement,
            website: p.website,
            contact: p.contact ?? null,
          },
        },
      });
      return org.id;
    });
    await this.notifications.flush(orgId);
  }
  async verification(s: Subject) {
    return this.db.$transaction(async (tx) => {
      const { org } = await this.own(tx, s, true);
      return {
        status: org.verificationStatus,
        rejectionReason: org.rejectionReason,
        history: await tx.organisationVerificationDecision.findMany({
          where: { organisationId: org.id },
          select: {
            previousStatus: true,
            status: true,
            rejectionReason: true,
            decidedAt: true,
          },
          orderBy: { decidedAt: "desc" },
        }),
      };
    });
  }
  async newsroom(s: Subject) {
    return this.db.$transaction(async (tx) => {
      const { org } = await this.own(tx, s, true);
      return {
        description: org.description,
        website: org.website,
        socialLinks: org.socialLinks,
        slug: org.slug,
        active: org.newsroomActive,
        moderated: org.newsroomSuspended,
        slugLocked: !!org.newsroomActivatedAt,
        status: org.verificationStatus,
      };
    });
  }
  async updateNewsroom(
    s: Subject,
    p: z.infer<typeof newsroomInput>,
    confirm: boolean,
  ) {
    const orgId = await this.mutate(s, true, async (tx, org) => {
      if (reserved.has(p.slug)) throw new BadRequestException();
      if (org.newsroomActivatedAt && org.slug !== p.slug)
        throw new ConflictException();
      if (
        await tx.organisation.findFirst({
          where: { slug: p.slug, id: { not: org.id } },
        })
      )
        throw new ConflictException();
      const reverify =
        org.website !== p.website && org.verificationStatus === "verified";
      if (reverify && !confirm) throw new ConflictException();
      const prior = {
        description: org.description,
        website: org.website,
        socialLinks: org.socialLinks,
        slug: org.slug,
        active: org.newsroomActive,
      };
      await tx.organisation.update({
        where: { id: org.id },
        data: {
          description: p.description,
          website: p.website,
          socialLinks: p.socialLinks,
          slug: p.slug,
          newsroomActive: p.active,
          newsroomActivatedAt:
            org.newsroomActivatedAt ?? (p.active ? new Date() : null),
          ...(reverify
            ? { verificationStatus: "pending_verification" as const }
            : {}),
        },
      });
      if (reverify) await this.pending(tx, org, s, "Newsroom website changed");
      await tx.auditEvent.create({
        data: {
          action: "organisation_newsroom_changed",
          actor: s.userId,
          object: org.id,
          organisationId: org.id,
          oldValues: prior,
          newValues: {
            description: p.description,
            website: p.website,
            socialLinks: p.socialLinks,
            slug: p.slug,
            active: p.active,
          },
        },
      });
      return org.id;
    });
    await this.notifications.flush(orgId);
  }
  async contacts(s: Subject) {
    return this.db.$transaction(async (tx) => {
      const { org } = await this.own(tx, s);
      return {
        items: await tx.clientContact.findMany({
          where: { organisationId: org.id },
          select: {
            id: true,
            name: true,
            role: true,
            email: true,
            phone: true,
          },
          orderBy: { name: "asc" },
        }),
        boilerplate: org.boilerplate,
        ...(org.boilerplateRich?{boilerplateRich:org.boilerplateRich}:{}),
      };
    });
  }
  contact(s: Subject, p: z.infer<typeof contactInput>, id?: string) {
    return this.mutate(s, false, async (tx, org) => {
      if (id) {
        if (
          !(await tx.clientContact.findFirst({
            where: { id, organisationId: org.id },
          }))
        )
          throw new NotFoundException();
      } else if (
        (await tx.clientContact.count({ where: { organisationId: org.id } })) >=
        50
      )
        throw new ConflictException();
      const row = id
        ? await tx.clientContact.update({ where: { id }, data: p })
        : await tx.clientContact.create({
            data: { organisationId: org.id, ...p },
          });
      await tx.auditEvent.create({
        data: {
          action: "organisation_contact_saved",
          actor: s.userId,
          object: row.id,
          organisationId: org.id,
        },
      });
      return { id: row.id, ...p };
    });
  }
  removeContact(s: Subject, id: string) {
    return this.mutate(s, false, async (tx, org) => {
      const deleted = await tx.clientContact.deleteMany({
        where: { id, organisationId: org.id },
      });
      if (!deleted.count) throw new NotFoundException();
      await tx.auditEvent.create({
        data: {
          action: "organisation_contact_removed",
          actor: s.userId,
          object: id,
          organisationId: org.id,
        },
      });
    });
  }
  boilerplate(s: Subject, {text,rich}: {text:string;rich?:Rich}) {
    return this.mutate(s, false, async (tx, org) => {
      await tx.organisation.update({
        where: { id: org.id },
        data: { boilerplate: rich?extract(rich):text,boilerplateRich:rich??Prisma.DbNull },
      });
      await tx.auditEvent.create({
        data: {
          action: "organisation_boilerplate_changed",
          actor: s.userId,
          object: org.id,
          organisationId: org.id,
        },
      });
    });
  }
  async dashboard(s: Subject) {
    return this.db.$transaction(async (tx) => {
      const { org, m } = await this.own(tx, s, false, true);
      const grouped = await tx.release.groupBy({
        by: ["status"],
        where: { organisationId: org.id },
        _count: true,
      });
      return {
        name: org.name,
        role: m.role,
        status: org.verificationStatus,
        memberCount: await tx.organisationMembership.count({
          where: { organisationId: org.id, revokedAt: null },
        }),
        releaseCounts: {
          ...Object.fromEntries(
            [
              "Draft",
              "Submitted",
              "InReview",
              "ChangesRequested",
              "Resubmitted",
              "Approved",
              "Scheduled",
              "Published",
              "Rejected",
              "Withdrawn",
            ].map((s) => [s, 0]),
          ),
          ...Object.fromEntries(grouped.map((r) => [r.status, r._count])),
        },
      };
    });
  }
  async members(s: Subject) {
    return this.db.$transaction(async (tx) => {
      const { org } = await this.own(tx, s, true);
      return tx.organisationMembership.findMany({
        where: { organisationId: org.id, revokedAt: null },
        select: {
          userId: true,
          role: true,
          user: { select: { name: true, email: true } },
        },
        orderBy: { createdAt: "asc" },
      });
    });
  }
  leave(s: Subject) {
    return this.mutate(s, false, async (tx, org) => {
      const m = await tx.organisationMembership.findUniqueOrThrow({
        where: {
          organisationId_userId: { organisationId: org.id, userId: s.userId },
        },
      });
      if (m.role !== "client_contributor") throw new ForbiddenException();
      await tx.organisationMembership.update({
        where: {
          organisationId_userId: { organisationId: org.id, userId: s.userId },
        },
        data: { revokedAt: new Date(), canSubmit: false },
      });
      await revokeMemberShares(tx,org.id,s.userId,s.userId);
      await tx.auditEvent.create({
        data: {
          action: "organisation_member_left",
          actor: s.userId,
          object: s.userId,
          organisationId: org.id,
        },
      });
      await this.notifications.queue(tx, org.id, "member_left");
      return org.id;
    }).then(async (id) => {
      await this.notifications.flush(id);
    });
  }
  async notificationsFor(s: Subject) {
    const where = { recipientId: s.userId };
    return {
      items: await this.db.notification.findMany({
        where,
        take: 100,
        select: {
          id: true,
          event: true,
          template: true,
          createdAt: true,
          readAt: true,
          state: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      unread: await this.db.notification.count({
        where: { ...where, readAt: null },
      }),
    };
  }
  async read(s: Subject, id?: string) {
    this.budget(s.userId);
    await this.db.$transaction(async (tx) => {
      await this.permissions.lockActor(tx, s);
      const changed = await tx.notification.updateMany({
        where: { recipientId: s.userId, ...(id ? { id } : {}) },
        data: { readAt: new Date() },
      });
      if (id && !changed.count) throw new NotFoundException();
      await tx.auditEvent.create({
        data: {
          action: "client_notifications_read",
          actor: s.userId,
          object: id ?? s.userId,
        },
      });
    });
  }
  newSlug(name: string) {
    const base = name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80)
      .replace(/-$/, "");
    if (reserved.has(base)) throw new BadRequestException();
    return (base || "organisation") + "-" + randomUUID().slice(0, 8);
  }
}
