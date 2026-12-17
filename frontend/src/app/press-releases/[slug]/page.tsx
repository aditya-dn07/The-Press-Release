import { permanentRedirect } from "next/navigation";
import ArticleContent from "@/components/ArticleContent";
import Link from "next/link";
import { meta, siteUrl } from "@/lib/seo";
export async function generateMetadata({ params }: SlugProps) {
  const path = "releases/" + encodeURIComponent((await params).slug);
  const [r, related] = await Promise.all([
    resource<Detail>(path),
    resource<Results>(path + "/related"),
  ]);
  const result = meta(
    "/press-releases/" + r.slug,
    r.title,
    r.summary ?? r.title,
    r.isDemo || related.items.some((item) => item.isDemo),
    true,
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
      title: r.title,
      description: r.summary ?? r.title,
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
    <PublicPage title={release.title}>
      <div className="story">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Article",
              headline: release.title,
              description: release.summary,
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
              author: { "@type": "Organization", name: release.company },
            }).replaceAll("<", "\\u003c"),
          }}
        />
        {release.isDemo && <DemoBadge />}
        <p>
          {release.newsroom ? (
            <Link prefetch={false} href={"/newsroom/" + release.newsroom}>
              {release.company}
            </Link>
          ) : (
            release.company
          )}{" "}
          · <ReleaseDate value={release.publishedAt} />
        </p>
        <SaveButtons slugs={[release.slug]} />
        <ArticleContent
          title={release.title}
          summary={release.summary}
          body={release.body}
          media={release.media}
        />
      </div>
      {related.items.length > 0 && (
        <section>
          <h2 className="section-title">Related releases</h2>
          <Cards items={related.items} />
        </section>
      )}
    </PublicPage>
  );
}
