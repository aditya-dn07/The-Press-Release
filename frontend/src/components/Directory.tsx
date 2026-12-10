import Link from "next/link";
import { api,type Category } from "@/lib/public-api";
import PublicPage from "./PublicPage";

export default async function Directory({type}:{type:"industries"|"locations"}) {
  const items=await api<Category[]>(type);
  const kinds=type==="industries"?["industry"]:["region","city"];
  return <PublicPage title={type==="industries"?"Industries":"Locations"}>{kinds.map(kind=><section key={kind}>
    <h2>{kind==="city"?"Cities":kind==="region"?"Regions":"Industry directory"}</h2>
    <ul className="directory-list">{items.filter(c=>c.kind===kind).map(c=><li key={c.slug}>
      <Link prefetch={false} href={"/"+type+"/"+c.slug}>{c.name}</Link> <span>{c.count} {c.count===1?"release":"releases"}</span></li>)}</ul>
  </section>)}</PublicPage>;
}
