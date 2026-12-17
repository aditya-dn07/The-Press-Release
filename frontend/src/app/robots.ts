import type { MetadataRoute } from "next";
import {identity,siteUrl} from "@/lib/seo";
export default async function robots():Promise<MetadataRoute.Robots> {
  const site=await identity();
  return {rules:{userAgent:"*",...(site.index?{allow:"/",disallow:"/api/"}:{disallow:"/"})},...(site.sitemap?{sitemap:siteUrl("/sitemap.xml")}:{})};
}
