import {
  PublicMediaService,
  emptyMedia,
  type PublicReleaseMedia,
} from "./media.service.js";
import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma.service.js";
import { Prisma } from "../generated/prisma/client.js";
import { readConfig } from "../config.js";
import {
  cityKey,
  criteria,
  pageToken,
  parseFilters,
  regionLinks,
  visibleReleases,
} from "./query.js";

const sql = Prisma.sql;
type Card = {
  seoTitle?:string;
  seoDescription?:string;
  slug: string;
  title: string;
  summary: string | null;
  publishedAt: Date;
  company: string;
  newsroom: string | null;
  isDemo: boolean;
};
type Row = Card & { id: string; stamp: string;body?:string|null;bodyRich?:Prisma.JsonValue };
const card = sql`v.slug, v.title, v.summary, v."seoTitle", v."seoDescription", v."publishedAt", v.company,
  CASE WHEN v."hasNewsroom" THEN v."companySlug" END AS newsroom, v.demo AS "isDemo"`;
type Category = {
  slug: string;
  name: string;
  count: number;
  kind: "industry" | "region" | "city";
};

@Injectable()
export class DiscoveryService {
  constructor(
    private readonly db: PrismaService,
    private readonly media: PublicMediaService,
  ) {}
  private readonly demo = readConfig(process.env).showDemo;
  private get visible() {
    return visibleReleases(this.demo);
  }

  async list(input: unknown, scope: Prisma.Sql = sql`true`,feed=false) {
    const f = parseFilters(input);
    const backwards = f.cursor?.[0] === "prev";
    const ascending = backwards !== (f.sort==='oldest');
    const order = ascending ? sql`ASC` : sql`DESC`;
    const priority=f.featured==="true"&&!f.sort?sql`-v."featureRank"`:sql`0::int`;
    const bound = f.cursor
      ? sql`AND (${priority},v."publishedAt",v.id) ${ascending ? sql`>` : sql`<`} (${f.cursor[3]??0}::int,${f.cursor[1]}::timestamptz,${f.cursor[2]}::uuid)`
      : Prisma.empty;
    const rows = await this.db.$queryRaw<
      Row[]
    >`WITH visible AS NOT MATERIALIZED (${this.visible})
      SELECT ${card}, v.id, ${feed?sql`v.body,v."bodyRich",`:Prisma.empty} ${priority} AS priority, to_char(v."publishedAt" AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS stamp
      FROM visible v WHERE (${scope}) AND ${criteria(f)} ${bound}
      ORDER BY priority ${order}, v."publishedAt" ${order}, v.id ${order} LIMIT ${f.limit + 1}`;
    const more = rows.length > f.limit;
    const page = rows.slice(0, f.limit);
    if (backwards) page.reverse();
    const media = await this.media.releases(page.map((r) => r.id));
    return {
      items: page.map(
        ({
          id,seoTitle,seoDescription,body,bodyRich,
          slug,
          title,
          summary,
          publishedAt,
          company,
          newsroom,
          isDemo,
        }) => ({
          ...(feed?{body,...(bodyRich?{bodyRich}:{}),media:media.get(id)??emptyMedia()}:{}),
          ...(seoTitle?{seoTitle}:{}),...(seoDescription?{seoDescription}:{}),
          slug,
          title,
          summary,
          publishedAt,
          company,
          newsroom,
          isDemo,
          image: thumb(media.get(id) ?? emptyMedia()),
        }),
      ),
      next:
        page.length && (backwards || more)
          ? pageToken("next", page[page.length - 1])
          : null,
      previous:
        page.length && (backwards ? more : !!f.cursor)
          ? pageToken("prev", page[0])
          : null,
    };
  }
  async detail(slug: string) {
    const rows = await this.db.$queryRaw<
      (Card & { id: string; body: string | null; bodyRich: Prisma.JsonValue })[]
    >`WITH visible AS (${this.visible})
      SELECT ${card}, v.id,v.body,v."bodyRich" FROM visible v WHERE v.slug=${slug}
      OR v.id IN (SELECT "releaseId" FROM "ReleaseSlugAlias" WHERE slug=${slug} AND "wasPublic")`;
    if (!rows.length) throw new NotFoundException();
    const { id, seoTitle,seoDescription, bodyRich,...r } = rows[0],
      media = (await this.media.releases([id])).get(id) ?? emptyMedia();
    return { ...r,...(bodyRich?{bodyRich}:{}),...(seoTitle?{seoTitle}:{}),...(seoDescription?{seoDescription}:{}), image: thumb(media), media };
  }
  async related(slug: string) {
    const [source] = await this.db.$queryRaw<{ slug: string }[]>`WITH visible AS (${this.visible})
      SELECT v.slug FROM visible v WHERE v.slug=${slug}
      OR v.id IN (SELECT "releaseId" FROM "ReleaseSlugAlias" WHERE slug=${slug} AND "wasPublic")`;
    if (!source) throw new NotFoundException();
    slug = source.slug;
    return this.list(
      { limit: 4 },
      sql`v.slug <> ${slug} AND EXISTS (SELECT 1 FROM visible source WHERE source.slug=${slug}
      AND (v."organisationId"=source."organisationId" OR EXISTS (SELECT 1 FROM "ReleaseIndustry" a
        JOIN "ReleaseIndustry" b USING ("industryId") WHERE a."releaseId"=v.id AND b."releaseId"=source.id)))`,
    );
  }
  industries() {
    return this.db.$queryRaw<Category[]>`WITH visible AS (${this.visible})
      SELECT i.slug,i.name,'industry' AS kind,count(v.id)::int AS count FROM "Industry" i
      LEFT JOIN "ReleaseIndustry" j ON j."industryId"=i.id LEFT JOIN visible v ON v.id=j."releaseId"
      WHERE i.active GROUP BY i.id ORDER BY i."sortOrder",i.name,i.slug`;
  }
  locations() {
    return this.db.$queryRaw<Category[]>`WITH visible AS (${this.visible})
      SELECT slug,name,kind,count FROM (SELECT g."sortOrder",g.slug,g.name,'region' AS kind,count(v.id)::int AS count FROM "Region" g
      LEFT JOIN ${regionLinks} j ON j."regionId"=g.id LEFT JOIN visible v ON v.id=j."releaseId"
      WHERE g.active AND g.country='NZ' GROUP BY g.id UNION ALL
      SELECT c."sortOrder",${cityKey}, c.name,'city',count(v.id)::int FROM "City" c JOIN "Region" cr ON cr.id=c."regionId"
      LEFT JOIN "ReleaseCity" j ON j."cityId"=c.id LEFT JOIN visible v ON v.id=j."releaseId"
      WHERE cr.country='NZ' AND cr.active AND c.active GROUP BY cr.id,c.id) entries ORDER BY kind DESC,"sortOrder",name,slug`;
  }
  topics(tags=false){
    const table=tags?sql`"Tag"`:sql`"Topic"`;
    const joins=tags?sql`"ReleaseTag" j ON j."tagId"=t.id`:sql`"ReleaseTopic" j ON j."topicId"=t.id`;
    return this.db.$queryRaw<Category[]>`WITH visible AS (${this.visible})
      SELECT t.slug,t.name,${tags?'tag':'topic'}::text AS kind,count(v.id)::int AS count FROM ${table} t
      LEFT JOIN ${joins} LEFT JOIN visible v ON v.id=j."releaseId" WHERE t.active
      GROUP BY t.id ${tags?sql`HAVING t.managed OR count(v.id)>0`:Prisma.empty} ORDER BY t."sortOrder",t.name,t.slug`;
  }
  async term(group:string,slug:string){
    if(!['industries','categories','locations','tags'].includes(group)||!/^[a-z0-9-]{1,160}$/.test(slug))throw new NotFoundException();
    const alias=await this.db.taxonomyAlias.findUnique({where:{path:group+'/'+slug}});
    if(alias)return {redirect:alias.target};
    const select={description:true,descriptionRich:true,seoTitle:true,seoDescription:true,icon:true};
    const where={active:true,slug};
    if(group==='industries')return this.db.industry.findFirst({where,select});
    if(group==='categories')return this.db.topic.findFirst({where,select});
    if(group==='tags')return this.db.tag.findFirst({where:{...where,managed:true},select});
    if(!slug.startsWith('city-'))return this.db.region.findFirst({where:{...where,country:'NZ'},select});
    const [city]=await this.db.$queryRaw<unknown[]>`SELECT c.description,c."descriptionRich",c."seoTitle",c."seoDescription",c.icon
      FROM "City" c JOIN "Region" cr ON cr.id=c."regionId" WHERE cr.country='NZ' AND cr.active AND c.active AND ${cityKey}=${slug}`;
    return city??null;
  }
  private get rooms() {
    return sql`SELECT slug,name,"isDemo",description,website,"socialLinks" FROM organisation WHERE slug IS NOT NULL AND
    "newsroomActive" AND NOT "newsroomSuspended" AND "verificationStatus"='verified' AND (${this.demo} OR NOT "isDemo")`;
  }
  newsrooms() {
    return this.db.$queryRaw<
      { slug: string; name: string; isDemo: boolean }[]
    >`SELECT slug,name,"isDemo" FROM (${this.rooms}) rooms ORDER BY slug`;
  }
  async newsroom(slug: string, query: unknown) {
    const [room] = await this.db.$queryRaw<
      {
        slug: string;
        name: string;
        isDemo: boolean;
        description: string;
        website: string | null;
        socialLinks: string[];
      }[]
    >`SELECT * FROM (${this.rooms}) rooms WHERE slug=${slug}`;
    if (!room) throw new NotFoundException();
    const [logo,releases] = await Promise.all([
      this.media.logo(slug),
      this.list(
        query,
        sql`v."hasNewsroom" AND v."companySlug"=${slug}`,
      ),
    ]);
    return {...room,logo,...releases};
  }
}

function thumb(media: PublicReleaseMedia) {
  const hero = media.images.find((i) => i.hero),
    v = hero?.variants.thumb;
  return hero && v
    ? { publicId: hero.publicId, altText: hero.altText, ...v }
    : null;
}
