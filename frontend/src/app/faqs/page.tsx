import Link from "next/link";
import PublicPage from "@/components/PublicPage";
export default function Faq(){return <PublicPage title="Frequently asked questions">
  <section><h2>Do I need an account to read?</h2><p>Anyone can read the public archive.</p></section>
  <section><h2>Where can I find new releases?</h2><p>Visit the latest releases or use the RSS feed for the whole archive, an industry or a location.</p><Link prefetch={false} href="/press-releases">Latest releases</Link></section>
  <section><h2>Can I submit an announcement?</h2><p>The submission portal is planned. Packages and prices will be announced later.</p><Link prefetch={false} href="/how-it-works">How publishing will work</Link></section>
</PublicPage>;}
