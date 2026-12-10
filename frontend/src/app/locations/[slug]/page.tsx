import Archive from "@/components/Archive";
import {discoveryMeta} from "@/lib/seo";
export async function generateMetadata({params,searchParams}:SlugProps & ListProps){
  const c=await category("locations",(await params).slug);
  return discoveryMeta("/locations/"+c.slug,c.name+" press releases","Browse published announcements for "+c.name+".",await searchParams);
}
import {category,type SlugProps,type ListProps} from "@/lib/public-api";
export default async function Page({params,searchParams}:SlugProps & ListProps){
  const c=await category("locations",(await params).slug),path="/locations/"+c.slug;
  return <Archive title={c.name+" releases"} path={path} fixed={{[c.kind]:c.slug}} query={await searchParams} feed={path+"/feed.xml"}/>;
}
