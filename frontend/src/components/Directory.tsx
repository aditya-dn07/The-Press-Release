import { NavigationLink as Link } from "./ReleaseNavigation";
import { entryApi,publicApiUnavailable,type Category } from "@/lib/public-api";
import Breadcrumbs from './Breadcrumbs';
import PublicPage from "./PublicPage";
import PublicWakeup from "./PublicWakeup";

export default async function Directory({type}:{type:"industries"|"locations"}) {
  const items=await entryApi<Category[]>(type).catch(error=>{
    if(publicApiUnavailable(error))return null;
    throw error;
  });
  const kinds=type==="industries"?["industry"]:["region","city"];
  return <PublicPage trail={<Breadcrumbs title={type==='industries'?'Industries':'Locations'} path={'/'+type}/>} title={type==="industries"?"Explore the industries moving New Zealand.":"Stories from across Aotearoa."}
    intro={type==="industries"?"Find your field. Discover published announcements by industry.":"Find announcements from the regions and cities that matter to you."}>{items===null?<PublicWakeup/>:kinds.map(kind=><section key={kind}>
    <h2>{kind==="city"?"Cities":kind==="region"?"Regions":"Industry directory"}</h2>
    {!items.some(c=>c.kind===kind)&&<div className="archive-empty"><p>Published {kind==="industry"?"industries":kind==="region"?"regions":"cities"} will appear here as the archive grows.</p><Link prefetch={false} href="/press-releases">Explore the release feed</Link></div>}
    <ul className="directory-list">{items.filter(c=>c.kind===kind).map(c=><li key={c.slug}>
      <Link prefetch={false} href={"/"+type+"/"+c.slug}>{c.name}</Link> <span>{c.count} {c.count===1?"release":"releases"}</span></li>)}</ul>
  </section>)}</PublicPage>;
}
