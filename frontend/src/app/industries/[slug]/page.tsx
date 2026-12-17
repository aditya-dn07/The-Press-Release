import Archive from "@/components/Archive";
import {discoveryMeta} from "@/lib/seo";
export async function generateMetadata({params,searchParams}:SlugProps & ListProps){
  const c=await category("industries",(await params).slug);
  return discoveryMeta("/industries/"+c.slug,c.seoTitle||c.name+" press releases",c.seoDescription||c.description||"Browse published announcements for "+c.name+".",await searchParams);
}
import {category,type SlugProps,type ListProps} from "@/lib/public-api";
export default async function Page({params,searchParams}:SlugProps & ListProps){
  const c=await category("industries",(await params).slug),path="/industries/"+c.slug;
  return <Archive intro={c.description} introRich={c.descriptionRich} icon={c.icon} title={c.name+" releases"} path={path} fixed={{[c.kind]:c.slug}} query={await searchParams} feed={path+"/feed.xml"}/>;
}
