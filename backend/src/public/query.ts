import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { Prisma } from '../generated/prisma/client.js';

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160);
const filters = z.strictObject({
  q: z.string().trim().max(160).optional(), industry: slug.optional(), topic:slug.optional(),tag:slug.optional(), region: slug.optional(), city: slug.optional(),
  sort:z.enum(['newest','oldest']).optional(),
  from: z.iso.date().optional(), to: z.iso.date().optional(), featured: z.enum(['true','false']).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(12), page: z.string().max(256).optional(),
});
const boundary = z.tuple([z.enum(['next','prev']), z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6}Z$/).pipe(z.iso.datetime()), z.uuid(),z.number().int().optional()]);
export function parseFilters(input: unknown) {
  const parsed = filters.safeParse(input);
  if (!parsed.success) throw new BadRequestException();
  const f = parsed.data;
  if (f.from && f.to && f.from > f.to) throw new BadRequestException();
  let cursor: z.infer<typeof boundary> | undefined;
  if (f.page) {
    try { cursor = boundary.parse(JSON.parse(Buffer.from(f.page, 'base64url').toString('utf8'))); }
    catch { throw new BadRequestException(); }
  }
  return { ...f, cursor };
}
export function pageToken(direction: string, row: { stamp: string; id: string; priority?:number }) {
  return Buffer.from(JSON.stringify([direction, row.stamp, row.id, ...(row.priority===undefined?[]:[row.priority])])).toString('base64url');
}
const sql = Prisma.sql;
export const cityKey = sql`('city-' || cr.slug || '-' || c.slug)`;
export const regionLinks = sql`(SELECT "releaseId", "regionId" FROM "ReleaseRegion"
  UNION SELECT rc."releaseId", c."regionId" FROM "ReleaseCity" rc JOIN "City" c ON c.id=rc."cityId")`;

// Every release query, including aggregate and XML sources, starts with this relation.
export function visibleReleases(showDemo: boolean) {
  return sql`SELECT r.*, o.name AS company, o.slug AS "companySlug",
    (o."newsroomActive" AND NOT o."newsroomSuspended" AND o."verificationStatus"='verified' AND o.slug IS NOT NULL) AS "hasNewsroom",
    (r."isDemo" OR o."isDemo") AS demo
    FROM "Release" r JOIN organisation o ON o.id=r."organisationId"
    WHERE r.status='Published' AND r."publishedAt" <= CURRENT_TIMESTAMP
      AND o."verificationStatus" NOT IN ('suspended','denied')
      AND (${showDemo} OR (NOT r."isDemo" AND NOT o."isDemo"))`;
}
export function criteria(f: ReturnType<typeof parseFilters>) {
  const checks: Prisma.Sql[] = [sql`true`];
  for (const term of (f.q ?? '').split(/\s+/).filter(Boolean)) {
    const query = sql`plainto_tsquery('simple', ${term})`;
    checks.push(sql`(to_tsvector('simple', v.title || ' ' || coalesce(v.summary,'') || ' ' || coalesce(v.body,'')) @@ ${query}
      OR v."organisationId" IN (SELECT id FROM organisation WHERE to_tsvector('simple', name) @@ ${query})
      OR v.id IN (SELECT rt."releaseId" FROM "ReleaseTag" rt JOIN "Tag" t ON t.id=rt."tagId" WHERE t.active AND to_tsvector('simple', t.name) @@ ${query}))`);
  }
  if (f.industry) checks.push(sql`v.id IN (SELECT ri."releaseId" FROM "ReleaseIndustry" ri JOIN "Industry" i ON i.id=ri."industryId" WHERE i.active AND i.slug=${f.industry})`);
  if (f.region) checks.push(sql`v.id IN (SELECT rr."releaseId" FROM ${regionLinks} rr JOIN "Region" g ON g.id=rr."regionId" WHERE g.active AND g.country='NZ' AND g.slug=${f.region})`);
  if (f.city) checks.push(sql`v.id IN (SELECT rc."releaseId" FROM "ReleaseCity" rc JOIN "City" c ON c.id=rc."cityId" JOIN "Region" cr ON cr.id=c."regionId" WHERE c.active AND cr.active AND cr.country='NZ' AND (c.slug=${f.city} OR ${cityKey}=${f.city}))`);
  if(f.topic)checks.push(sql`v.id IN (SELECT j."releaseId" FROM "ReleaseTopic" j JOIN "Topic" t ON t.id=j."topicId" WHERE t.active AND t.slug=${f.topic})`);
  if(f.tag)checks.push(sql`v.id IN (SELECT j."releaseId" FROM "ReleaseTag" j JOIN "Tag" t ON t.id=j."tagId" WHERE t.active AND t.slug=${f.tag})`);
  if (f.from) checks.push(sql`v."publishedAt" >= (${f.from}::date::timestamp AT TIME ZONE 'Pacific/Auckland')`);
  if (f.to) checks.push(sql`v."publishedAt" < ((${f.to}::date + 1)::timestamp AT TIME ZONE 'Pacific/Auckland')`);
  if (f.featured) checks.push(sql`(v.featured AND (v."featureStart" IS NULL OR v."featureStart"<=CURRENT_TIMESTAMP) AND (v."featureEnd" IS NULL OR v."featureEnd">CURRENT_TIMESTAMP))=${f.featured === 'true'}`);
  return Prisma.join(checks, ' AND ');
}
