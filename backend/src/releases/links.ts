import { NotFoundException } from "@nestjs/common";
import type { Prisma } from "../generated/prisma/client.js";
import { slug as slugSchema } from "../client/contracts.js";
import { ReleaseError } from "./errors.js";

type Tx = Prisma.TransactionClient;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const staticPaths = new Set(["new", "entitlements", "options", "samples"]);
const usableSlug = (slug: string) => !uuid.test(slug) && !staticPaths.has(slug);

function words(text: string) {
  return text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function articleStem(publisher: string, title: string) {
  const prefix = words(publisher).slice(0, 36).replace(/-$/, "") || "publisher";
  const headline = words(title) || (title.trim() ? "article" : "untitled-release");
  const lastWord = prefix.slice(prefix.lastIndexOf("-") + 1);
  const combined = headline === prefix || headline.startsWith(prefix + "-")
    ? headline
    : prefix + "-" + (headline.startsWith(lastWord + "-") ? headline.slice(lastWord.length + 1) : headline);
  return combined.slice(0, 112).replace(/-$/, "");
}

// A publisher can override the generated name before submitting. Keep custom
// links, but don't freeze a half-typed headline on the first autosave.
export function followsHeadline(publisher: string, title: string, slug: string) {
  const stem = articleStem(publisher, title);
  return slug === stem || (slug.startsWith(stem + "-") && /^\d+$/.test(slug.slice(stem.length + 1)));
}

// Translate a browser link only for reads. Callers still check membership and
// review permissions on the resolved record. Mutations always use its UUID.
export async function releaseId(tx: Tx, key: string, organisationId?: string) {
  if (uuid.test(key)) return key;
  if (!slugSchema.safeParse(key).success) throw new NotFoundException();
  const row = await tx.release.findFirst({
    where: { organisationId, OR: [{ slug: key }, { slugAliases: { some: { slug: key } } }] },
    select: { id: true },
  });
  if (!row) throw new NotFoundException();
  return row.id;
}

// All slug writers take the same transaction lock, including manual edits.
export async function allocateSlug(tx: Tx, publisher: string, title: string,
  current?: {id: string; slug: string}, custom?: string) {
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext('release-slug'))`;
  const stem = articleStem(publisher, title);
  // A busy newsroom can have many former untitled links. Fetch their suffixes
  // together instead of making a round trip for each occupied number.
  const where = custom ? { slug: custom } : {
    OR: [{ slug: stem }, { slug: { startsWith: stem + "-" } }],
  };
  const used = new Set((await tx.release.findMany({where,select:{slug:true}})).map(r=>r.slug));
  const aliases = new Map((await tx.releaseSlugAlias.findMany({where})).map(r=>[r.slug,r.releaseId]));
  for (let n = 1; ; n++) {
    const slug = custom ?? (n === 1 ? stem : stem + "-" + n);
    if (current?.slug === slug) return slug;
    const alias = aliases.get(slug);
    if (!usableSlug(slug) || used.has(slug) || (alias && alias !== current?.id)) {
      if (custom) throw conflict();
      continue;
    }
    if (alias) await tx.releaseSlugAlias.delete({where:{slug}});
    if (current) await tx.releaseSlugAlias.create({data:{slug:current.slug,releaseId:current.id}});
    return slug;
  }
}

function conflict() {
  return new ReleaseError(409, {code:"slug_conflict",message:"This slug is already used or reserved."});
}
