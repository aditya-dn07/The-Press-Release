import Link from "next/link";
import {discoveryMeta} from "@/lib/seo";
export async function generateMetadata(){return discoveryMeta("/","New Zealand press releases","Discover the latest announcements from across Aotearoa New Zealand.");}
import {api,type Results} from "@/lib/public-api";
import PublicPage from "@/components/PublicPage";
import {Cards} from "@/components/ReleaseList";
import SampleReleases from '@/components/SampleReleases';
export const dynamic="force-dynamic";
export default async function Home() {
  const [latest,featured]=await Promise.all(["releases","featured"].map(path=>api<Results>(path,new URLSearchParams({limit:"3"}))));
  return <PublicPage title="New Zealand press releases" intro="Read announcements from organisations across Aotearoa New Zealand.">
    {latest.items.length ? <section><h2 className="section-title">Latest releases</h2><Cards items={latest.items}/><Link prefetch={false} href="/press-releases">Browse all releases</Link></section>
      : <><SampleReleases /><p><Link prefetch={false} href="/press-releases">Browse all releases</Link></p></>}
    {featured.items.length > 0 && <section><h2 className="section-title">Featured releases</h2><Cards items={featured.items}/><Link prefetch={false} href="/featured">Browse featured releases</Link></section>}
  </PublicPage>;
}
