import ManagedPage from "@/components/ManagedPage";
export default function Page(){return <ManagedPage name="how-it-works"><Original/></ManagedPage>;}
import Link from "next/link";
import PublicPage from "@/components/PublicPage";
function Original(){return <PublicPage title="Every announcement starts a conversation." intro="Discover the news. Prepare your story. Give it a place to be found.">
  <div className="info-grid">
    <section className="info-panel"><span className="discovery-number">01 / DISCOVER</span><h2>Read a release</h2><p>Browse published announcements, search the archive, or explore an industry or location. Each release has its own page.</p><Link prefetch={false} href="/press-releases">Explore the archive</Link></section>
    <section className="info-panel"><span className="discovery-number">02 / PREPARE</span><h2>Share your news</h2><p>Use the publisher workspace to prepare a draft, manage your organisation’s details and submit an announcement for editorial review. Sign-in is required.</p><Link prefetch={false} href="/publisher/start">Publisher workspace</Link></section>
    <section className="info-panel"><span className="discovery-number">03 / PUBLISH</span><h2>A home for your story</h2><p>Published releases appear on this site, in eligible company newsrooms and in RSS feeds. Email notifications are planned.</p><a href="/feed.xml">Open the RSS feed</a></section>
  </div>
  <section className="info-strip"><div><h2>Ready to shape your announcement?</h2><p>Start with a clear headline, confirmed facts and a story worth sharing.</p></div><Link prefetch={false} href="/editorial-guidelines" className="editorial-button">Read the guidelines</Link></section>
</PublicPage>;}
