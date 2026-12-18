import RichCopy from "./RichCopy";
import type {Rich} from "../../../backend/src/releases/format";
import Breadcrumbs from './Breadcrumbs';
import Icon from "./Icon";
import Link from "next/link";
import Form from "next/form";
import { api, entryApi, parameters, publicApiUnavailable, PublicApiError, type Category, type Query, type Results } from "@/lib/public-api";
import { Cards, Pages } from "./ReleaseList";
import PublicPage from "./PublicPage";
import {FollowButton} from "./ReaderButtons";
import SampleReleases from './SampleReleases';
import {withPublicRateLimit} from './RequestNotice';
import PublicWakeup from './PublicWakeup';

// Suggestions never change the query or expose unpublished taxonomy.
function near(a:string,b:string){
  if(a.length<4||Math.abs(a.length-b.length)>1||a===b)return false;
  let i=0;
  while(i<Math.min(a.length,b.length)&&a[i]===b[i])i++;
  if(a.length===b.length)return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
  return a.length>b.length?a.slice(i+1)===b.slice(i):b.slice(i+1)===a.slice(i);
}

export default withPublicRateLimit(async function Archive({title,intro,introRich,icon,path,query,fixed={},filterForm=false,feed}:{title:string;intro?:string;introRich?:Rich;icon?:string;path:string;query:Query;fixed?:Record<string,string>;filterForm?:boolean;feed?:string}) {
  const selected=parameters({...query,...fixed});
  const expanded=filterForm||path==='/featured'||Object.keys(fixed).length>0;
  const entry=path==='/press-releases'||path==='/featured';
  const read=entry?entryApi:api;
  const warming=()=> <PublicPage trail={<Breadcrumbs title={title} path={path}/>} title={title}><PublicWakeup/></PublicPage>;
  const releaseRequest=read<Results>(path==="/featured"?"featured":"releases",selected).catch(e=>{
    if (!(e instanceof PublicApiError) || e.status!==400) throw e;
    return null;
  });
  const filters=expanded?Promise.all([read<Category[]>("categories"),read<Category[]>("tags"),read<Category[]>("industries"),read<Category[]>("locations")]):null;
  // Keep the invalid-query response independent of the filter lookup result.
  const [releases, filterOptions]=await Promise.allSettled([releaseRequest,filters]);
  if(releases.status==='rejected'){
    if(entry&&publicApiUnavailable(releases.reason))return warming();
    throw releases.reason;
  }
  const data=releases.value;
  if(!data){
    return <PublicPage trail={<Breadcrumbs title={title} path={path}/>} title={title}><p>Check the search terms, dates or page link.</p><Link prefetch={false} href={path}>Clear filters</Link></PublicPage>;
  }
  if(filterOptions.status==='rejected'){
    if(entry&&publicApiUnavailable(filterOptions.reason))return warming();
    throw filterOptions.reason;
  }
  const [topics,tags,industries,places]=filterOptions.value??[[],[],[],[]];
  const keyword=selected.get('q')??'';
  const suggestion=!data.items.length&&keyword?[...industries,...places,...topics,...tags].find(term=>near(keyword.toLowerCase(),term.name.toLowerCase())):null;
  const showSamples=path==='/press-releases'&&!selected.size&&!data.items.length&&
    await entryApi<{demo:boolean}>('edition').then(result=>result.demo).catch(()=>false);
  return <PublicPage trail={<Breadcrumbs title={title} path={path}/>} title={title}>
    {icon&&<Icon name={icon}/>}{intro&&<RichCopy profile="light" rich={introRich} text={intro}/>}
    {expanded && <Form key={selected.toString()} className="archive-filters" action={path} prefetch={false}>
      <label>Keywords<input name="q" type="search" maxLength={160} defaultValue={selected.get("q")??""}/></label>
      {(["industry","region","city"] as const).filter(key=>!fixed[key]).map(key=><label key={key}>{key==="industry"?"Industry":key==="city"?"City":"Region"}
        <select name={key} defaultValue={selected.get(key)??""}><option value="">All</option>
        {(key==="industry"?industries:places.filter(p=>p.kind===key)).map(p=><option key={p.slug} value={p.slug}>{p.name}</option>)}</select></label>)}
      {(["topic","tag"] as const).filter(key=>!fixed[key]).map(key=><label key={key}>{key==="topic"?"Category":"Tag"}
        <select name={key} defaultValue={selected.get(key)??""}><option value="">All</option>
        {(key==="topic"?topics:tags).map(t=><option key={t.slug} value={t.slug}>{t.name}</option>)}</select></label>)}
      <label>From<input name="from" type="date" defaultValue={selected.get("from")??""}/></label>
      <label>To<input name="to" type="date" defaultValue={selected.get("to")??""}/></label>
      <label>Sort by<select name="sort" defaultValue={selected.get("sort")??""}><option value="">{path==="/featured"?"Editorial order":"Default order"}</option><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
      {path!=="/featured"&&<label><input type="checkbox" name="featured" value="true" defaultChecked={selected.get("featured")==="true"}/> Featured only</label>}
      <button>Apply filters</button>
      {/* Use a document navigation so the browser also clears unsubmitted field edits. */}
      <a href={path}>Clear filters</a></Form>}
    {Object.entries(fixed).filter(([k])=>!["topic","tag"].includes(k)).map(([kind,slug])=><FollowButton key={slug} type={kind==="industry"?"industry":"location"} slug={slug}/>)}
    {feed && <p><a href={feed}>RSS feed</a></p>}
    {showSamples?<SampleReleases/>:<Cards items={data.items} keyword={keyword}/>}
    {suggestion&&<p>Did you mean <Link href={'/press-releases?'+new URLSearchParams({[suggestion.kind]:suggestion.slug})}>{suggestion.name}</Link>?</p>}
    {!data.items.length&&!showSamples&&<p>Try fewer keywords or a wider date range. <Link href="/press-releases">Browse all releases</Link></p>}
    <Pages data={data} path={path} query={query}/>
  </PublicPage>;
});
