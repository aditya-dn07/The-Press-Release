import Link from "next/link";
import PublicPage from "@/components/PublicPage";
import {Cards,DemoBadge} from "@/components/ReleaseList";
import {ReleaseDate} from "@/components/ReleaseNavigation";
import {resource,type Detail,type Results,type SlugProps} from "@/lib/public-api";
export default async function Release({params}:SlugProps) {
  const path="releases/"+encodeURIComponent((await params).slug);
  const [release,related]=await Promise.all([resource<Detail>(path),resource<Results>(path+"/related")]);
  return <PublicPage title={release.title}><article aria-label={release.title} className="story">
    {release.isDemo && <DemoBadge/>}<p>{release.newsroom?<Link href={"/newsroom/"+release.newsroom}>{release.company}</Link>:release.company} · <ReleaseDate value={release.publishedAt}/></p>
    <div className="press-placeholder story-art" aria-hidden="true"/><p className="press-intro">{release.summary}</p>
    {(release.body??"").split(/\n\s*\n/).map((p,i)=><p key={i}>{p}</p>)}</article>
    {related.items.length>0 && <section><h2 className="section-title">Related releases</h2><Cards items={related.items}/></section>}
  </PublicPage>;
}
