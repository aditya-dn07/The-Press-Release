import "server-only";
import Image from "next/image";
import type { ArticleMedia, PublicImage } from "@/lib/media-types";
import { renderBody } from "../../../backend/src/releases/format";
export default function ArticleContent({
  title,
  summary,
  body,
  media,
}: {
  title: string;
  summary: string | null;
  body: string | null;
  media?: ArticleMedia;
}) {
  const hero = media?.images.find((i) => i.hero);
  const figure = (image: PublicImage, eager = false) => {
    const v = image.variants.hero;
    if (!v) return null;
    return (
      <figure key={image.publicId}>
        <Image
          unoptimized
          src={v.url}
          width={v.width}
          height={v.height}
          alt={image.altText}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="release-image"
        />
        {(image.caption || image.credit) && (
          <figcaption>
            {image.caption}
            {image.credit && <span> · {image.credit}</span>}
          </figcaption>
        )}
      </figure>
    );
  };
  return (
    <article aria-label={title} className="story">
      {hero ? (
        figure(hero, true)
      ) : (
        <div className="press-placeholder story-art" aria-hidden="true" />
      )}
      <p className="press-intro">{summary}</p>
      <div dangerouslySetInnerHTML={{ __html: renderBody(body ?? "") }} />
      {media?.images.filter((i) => !i.hero).map((i) => figure(i))}
      {media?.videoUrl && (
        <p>
          <a href={media.videoUrl} rel="nofollow noopener noreferrer">
            Video link
          </a>
        </p>
      )}
    </article>
  );
}
