import type { Metadata } from "next";
import "@fontsource-variable/public-sans/wght.css";
import "@fontsource-variable/public-sans/wght-italic.css";
import "./globals.css";
import "./template.css";
import "./discovery.css";
import "./workspace.css";
import "./editorial.css";
import "./auth.css";
import "./rich.css";
import SiteSession from "@/components/SiteSession";

export const maxDuration = 60;

import {identity,siteUrl} from "@/lib/seo";
import {SiteIdentity} from "@/components/SiteIdentity";
export async function generateMetadata():Promise<Metadata>{
  const site=await identity();
  return {title:site.name,description:site.description,
    ...(!site.index?{robots:{index:false,follow:false}}:{}),
    openGraph:{title:site.name,description:site.description,siteName:site.name,...(site.og?{images:[siteUrl(site.og)]}:{})},
    twitter:{card:site.og?'summary_large_image':'summary',title:site.name,description:site.description,...(site.og?{images:[siteUrl(site.og)]}:{})},
    icons:{icon:site.favicon,shortcut:site.favicon,apple:site.favicon}};
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light">
      <body className="antialiased">
        <SiteIdentity value={await identity()}><SiteSession>{children}</SiteSession></SiteIdentity>
      </body>
    </html>
  );
}
