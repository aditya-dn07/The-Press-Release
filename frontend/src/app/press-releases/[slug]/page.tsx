import {convert,extract} from "../../../../../backend/src/releases/format";
function storyText(r:Detail){return r.bodyRich?r.body??"":extract(convert(r.body??"",true));}
function description(r:Detail){return r.seoDescription||r.summary||storyText(r).slice(0,170)||r.title;}
import { permanentRedirect } from "next/navigation";
import Breadcrumbs from '@/components/Breadcrumbs';
import ArticleActions from "@/components/ArticleActions";
import ArticleContent from "@/components/ArticleContent";
import Link from "next/link";
import { identity,meta, siteUrl } from "@/lib/seo";
export async function generateMetadata({ params }: SlugProps) {
  const path = "releases/" + encodeURIComponent((await params).slug);
  const [r, related] = await Promise.all([
    resource<Detail>(path),
    resource<Results>(path + "/related"),
  ]);
  const result = meta(
    "/press-releases/" + r.slug,
    r.seoTitle||r.title,
    description(r),
    r.isDemo || related.items.some((item) => item.isDemo),
    true,await identity(),
  );
  const chosen = r.media.images.find((i) => i.publicId === r.media.socialImage),
    image = chosen?.variants.social;
  if (image) {
    result.openGraph = {
      ...result.openGraph,
      images: [
        {
          url: siteUrl(image.url),
          width: image.width,
          height: image.height,
          alt: chosen!.altText,
        },
      ],
    };
    result.twitter = {
      card: "summary_large_image",
      title: r.seoTitle||r.title,
      description: description(r),
      images: [{ url: siteUrl(image.url), alt: chosen!.altText }],
    };
  }
  return result;
}
import PublicPage from "@/components/PublicPage";
import { Cards, DemoBadge } from "@/components/ReleaseList";
import { ReleaseDate } from "@/components/ReleaseNavigation";
import { SaveButtons } from "@/components/ReaderButtons";
import {
  resource,
  type Detail,
  type Results,
  type SlugProps,
} from "@/lib/public-api";
export default async function Release({ params }: SlugProps) {
  const path = "releases/" + encodeURIComponent((await params).slug);
  const [release, related] = await Promise.all([
    resource<Detail>(path),
    resource<Results>(path + "/related"),
  ]);
  if ((await params).slug !== release.slug) permanentRedirect("/press-releases/" + release.slug);
  return (
    <PublicPage title={release.title} trail={<Breadcrumbs title={release.title} path={"/press-releases/"+release.slug}/>}>
      <div className="story">
        <script data-story="true"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "NewsArticle",
              headline: release.title,
              description: description(release),
              articleBody:storyText(release),
              datePublished: release.publishedAt,
              mainEntityOfPage: siteUrl("/press-releases/" + release.slug),
              ...(release.media.images.find(
                (i) => i.publicId === release.media.socialImage,
              )?.variants.social
                ? {
                    image: siteUrl(
                      release.media.images.find(
                        (i) => i.publicId === release.media.socialImage,
                      )!.variants.social.url,
                    ),
                  }
                : {}),
              author: { "@type": "Organization", name: release.company,...(release.newsroom?{url:siteUrl('/newsroom/'+release.newsroom)}:{}) },
              publisher: {"@type":"Organization",name:(await identity()).name,url:siteUrl('/')},
            }).replaceAll("<", "\\u003c"),
          }}
        />
        {release.isDemo && <DemoBadge />}
        <div className="published-by">
          <div><span>Published by</span>
            {release.newsroom?<Link prefetch={false} href={"/newsroom/"+release.newsroom}>{release.company}</Link>:<strong>{release.company}</strong>}
          </div>
          <ReleaseDate value={release.publishedAt} includeTime/>
        </div>
        <div className="story-tools">
          <ArticleActions title={release.title} url={siteUrl("/press-releases/"+release.slug)}/>
          <SaveButtons slugs={[release.slug]} />
        </div>
        <ArticleContent
          title={release.title}
          summary={release.summary}
          body={release.body}
          bodyRich={release.bodyRich}
          media={release.media}
        />
      </div>
      {related.items.length > 0 && (
        <section className="related-releases">
          <h2 className="section-title">Related releases</h2>
          <Cards items={related.items} />
        </section>
      )}
    </PublicPage>
  );
}
