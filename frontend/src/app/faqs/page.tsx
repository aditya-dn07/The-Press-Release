import ManagedPage from "@/components/ManagedPage";
export default function Page(){return <ManagedPage name="faqs"><Original/></ManagedPage>;}
import Link from "next/link";
import PublicPage from "@/components/PublicPage";
function Original(){return <PublicPage title="A little more clarity." intro="Answers to common questions about reading, discovering and sharing announcements.">
  <div className="faq-layout"><aside><p className="editorial-eyebrow">Frequently asked questions</p><h2>Good questions.<br/>Straight answers.</h2><p>Need something else?</p><Link prefetch={false} href="/contact" className="editorial-text-link">Talk to the team</Link></aside>
    <div className="faq-list"><details open><summary>Do I need an account to read?</summary><p>Anyone can read the public archive.</p></details>
      <details><summary>Where can I find new releases?</summary><p>Visit the latest releases or use the RSS feed for the whole archive, an industry or a location.</p><Link prefetch={false} href="/press-releases">Latest releases</Link></details>
      <details><summary>Can I submit an announcement?</summary><p>Sign in to access the publisher workspace and prepare an announcement for editorial review. Packages and prices will be announced later.</p><Link prefetch={false} href="/how-it-works">How publishing works</Link></details></div>
  </div>
</PublicPage>;}
