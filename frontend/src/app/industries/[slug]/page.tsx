import Archive from "@/components/Archive";
import {category,type SlugProps,type ListProps} from "@/lib/public-api";
export default async function Page({params,searchParams}:SlugProps & ListProps){
  const c=await category("industries",(await params).slug),path="/industries/"+c.slug;
  return <Archive title={c.name+" releases"} path={path} fixed={{[c.kind]:c.slug}} query={await searchParams} feed={path+"/feed.xml"}/>;
}
