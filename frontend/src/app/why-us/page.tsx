import Link from "next/link";
import PublicPage from "@/components/PublicPage";
export default function Why(){return <PublicPage title="Why The Press Release?">
  <section><h2>A New Zealand archive</h2><p>Find announcements by keyword, company name, industry, region or city.</p><Link prefetch={false} href="/locations">Explore locations</Link></section>
  <section><h2>Read from the source</h2><p>Each announcement shows the issuing organisation and publication date. Active company newsrooms collect their published releases in one place.</p></section>
</PublicPage>;}
