import Link from "next/link";
import PublicPage from "@/components/PublicPage";
export default function How(){return <PublicPage title="How it works">
  <section><h2>Read a release</h2><p>Browse published announcements, search the archive, or explore an industry or location. Each release has its own page.</p><Link prefetch={false} href="/press-releases">Explore the archive</Link></section>
  <section><h2>Submit a release</h2><p>The client submission portal and editorial review are planned for a later stage. Submissions are not open yet.</p></section>
  <section><h2>Owned-site publishing</h2><p>Published releases appear on this site, in eligible company newsrooms and in RSS feeds. Email notifications are planned.</p><a href="/feed.xml">Open the RSS feed</a></section>
</PublicPage>;}
