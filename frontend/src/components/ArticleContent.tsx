import RichCopy from "./RichCopy";
import {imageRefs,type Rich} from "../../../backend/src/releases/format";
import ReleaseImage from "./ReleaseImage";
import type { PublicImage } from "@/lib/media-types";
export default function ArticleContent({
  title,
  summary,
  body,
  bodyRich,
  embedded=false,
  media,
}: {
  title: string;
  summary: string | null;
  body: string | null;
  bodyRich?:Rich;
  embedded?:boolean;
  media?: {
    images: (PublicImage | (Omit<PublicImage, "publicId"> & { id: string }))[];
    videoUrl: string | null;
  };
}) {
  const Container=embedded?"div":"article";
  const used=new Set(bodyRich?imageRefs(bodyRich):[]);
  const remaining=media?.images.filter(i=>!("publicId" in i&&used.has(i.publicId)));
  const hero = remaining?.find((i) => i.hero);
  const figure = (
    image: PublicImage | (Omit<PublicImage, "publicId"> & { id: string }),
    eager = false,
  ) => {
    const v = image.variants.hero;
    if (!v) return null;
    return (
      <figure key={"publicId" in image ? image.publicId : image.id}>
        <ReleaseImage
          unoptimized
          src={v.url}
          width={v.width}
          height={v.height}
          alt={image.altText||"Image awaiting alt text"}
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
    <Container aria-label={embedded?undefined:title} className="story">
      {hero ? (
        figure(hero, true)
      ) : !embedded&&!used.size&&<div className="press-placeholder story-art" aria-hidden="true" />}
      {summary && <p className="press-intro">{summary}</p>}
      <RichCopy text={body??""} rich={bodyRich} profile="story" images={media?.images}/>
      {remaining?.some(i=>!i.hero)&&<section className="story-gallery" aria-label="Media gallery">
        {remaining.filter(i=>!i.hero).map(i=>figure(i))}
      </section>}
      {media?.videoUrl && (
        <p>
          <a href={media.videoUrl} rel="nofollow noopener noreferrer">
            Video link
          </a>
        </p>
      )}
    </Container>
  );
}
