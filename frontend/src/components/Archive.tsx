import Link from "next/link";
import { api, parameters, PublicApiError, type Category, type Query, type Results } from "@/lib/public-api";
import { Cards, Pages } from "./ReleaseList";
import PublicPage from "./PublicPage";
import {FollowButton} from "./ReaderButtons";
import SampleReleases from './SampleReleases';

export default async function Archive({title,path,query,fixed={},filterForm=false,feed}:{title:string;path:string;query:Query;fixed?:Record<string,string>;filterForm?:boolean;feed?:string}) {
  let data: Results;
  const selected=parameters({...query,...fixed});
  try { data=await api<Results>(path==="/featured"?"featured":"releases",selected); }
  catch(e) {
    if (!(e instanceof PublicApiError) || e.status!==400) throw e;
    return <PublicPage title={title}><p>Check the search terms, dates or page link.</p><Link prefetch={false} href={path}>Clear filters</Link></PublicPage>;
  }
  const [industries,places] = filterForm ? await Promise.all([api<Category[]>("industries"),api<Category[]>("locations")]) : [[],[]];
  return <PublicPage title={title}>
    {filterForm && <form className="archive-filters" action={path}>
      <label>Keywords<input name="q" type="search" maxLength={160} defaultValue={selected.get("q")??""}/></label>
      {(["industry","region","city"] as const).map(key=><label key={key}>{key==="industry"?"Industry":key==="city"?"City":"Region"}
        <select name={key} defaultValue={selected.get(key)??""}><option value="">All</option>
        {(key==="industry"?industries:places.filter(p=>p.kind===key)).map(p=><option key={p.slug} value={p.slug}>{p.name}</option>)}</select></label>)}
      <label>From<input name="from" type="date" defaultValue={selected.get("from")??""}/></label>
      <label>To<input name="to" type="date" defaultValue={selected.get("to")??""}/></label>
      <label><input type="checkbox" name="featured" value="true" defaultChecked={selected.get("featured")==="true"}/> Featured only</label>
      <button>Apply filters</button><Link prefetch={false} href={path}>Clear filters</Link></form>}
    {Object.entries(fixed).map(([kind,slug])=><FollowButton key={slug} type={kind==="industry"?"industry":"location"} slug={slug}/>)}
    {feed && <p><a href={feed}>RSS feed</a></p>}
    {path === '/press-releases' && !selected.size && !data.items.length
      ? <SampleReleases /> : <Cards items={data.items}/>}
    <Pages data={data} path={path} query={query}/>
  </PublicPage>;
}
