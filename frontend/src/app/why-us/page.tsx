import ManagedPage from "@/components/ManagedPage";
export default function Page(){return <ManagedPage name="why-us"><Original/></ManagedPage>;}
import Link from "next/link";
import PublicPage from "@/components/PublicPage";
function Original(){return <PublicPage title="Local stories. A wider perspective." intro="A dedicated place for announcements from organisations across Aotearoa New Zealand.">
  <div className="info-grid two-columns"><section className="info-panel"><span className="discovery-number">01 / BUILT AROUND AOTEAROA</span><h2>A New Zealand archive</h2><p>Find announcements by keyword, company name, industry, region or city.</p><Link prefetch={false} href="/locations">Explore locations</Link></section>
    <section className="info-panel"><span className="discovery-number">02 / CONTEXT THAT MATTERS</span><h2>Read from the source</h2><p>Each announcement shows the issuing organisation and publication date. Active company newsrooms collect their published releases in one place.</p><Link prefetch={false} href="/press-releases">Discover releases</Link></section></div>
</PublicPage>;}
