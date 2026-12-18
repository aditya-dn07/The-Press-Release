import Breadcrumbs from '@/components/Breadcrumbs';
import ReleaseImage from "@/components/ReleaseImage";
import PublicPage from "@/components/PublicPage";
import { FollowButton } from "@/components/ReaderButtons";
import { discoveryMeta,siteUrl } from "@/lib/seo";
export async function generateMetadata({
  params,
  searchParams,
}: SlugProps & ListProps) {
  const slug = (await params).slug,
    query = await searchParams;
  const room = await resource<Room & Results>(
    "newsrooms/" + encodeURIComponent(slug),
    parameters(query),
  );
  return discoveryMeta(
    "/newsroom/" + slug,
    room.name + " newsroom",
    "Published releases from " + room.name + ".",
    query,
  );
}
import { Cards, DemoBadge, Pages } from "@/components/ReleaseList";
import {
  resource,
  parameters,
  type Room,
  type Results,
  type SlugProps,
  type ListProps,
} from "@/lib/public-api";
export default async function Newsroom({
  params,
  searchParams,
}: SlugProps & ListProps) {
  const slug = (await params).slug,
    query = await searchParams;
  const room = await resource<Room & Results>(
    "newsrooms/" + encodeURIComponent(slug),
    parameters(query),
  );
  return (
    <PublicPage trail={<Breadcrumbs title={room.name} path={'/newsroom/'+slug}/>} title={room.name + " newsroom"}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({
        '@context':'https://schema.org','@type':'Organization',name:room.name,url:siteUrl('/newsroom/'+slug),
        ...(room.logo?{logo:siteUrl(room.logo.url)}:{})
      }).replaceAll('<','\\u003c')}}/>
      {room.logo && (
        <ReleaseImage
          unoptimized
          src={room.logo.url}
          alt={room.logo.altText}
          width={room.logo.width}
          height={room.logo.height}
          loading="lazy"
          decoding="async"
          className="newsroom-logo"
        />
      )}
      <FollowButton type="company" slug={slug} />
      {room.isDemo && <DemoBadge />}
      <p>{room.description}</p>
      {room.website && (
        <p>
          <a href={room.website} rel="nofollow noopener noreferrer">
            Website
          </a>
        </p>
      )}
      {room.socialLinks?.map((link) => (
        <p key={link}>
          <a href={link} rel="nofollow noopener noreferrer">
            {link}
          </a>
        </p>
      ))}
      <Cards items={room.items} />
      <Pages data={room} path={"/newsroom/" + slug} query={query} />
    </PublicPage>
  );
}
