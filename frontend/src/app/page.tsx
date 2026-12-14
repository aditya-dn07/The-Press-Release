import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { discoveryMeta } from "@/lib/seo";
import { api, type Card, type Category, type Results } from "@/lib/public-api";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { sampleReleases } from "@/lib/sample-releases";
import styles from "./home.module.css";

export async function generateMetadata() {
  return discoveryMeta("/", "New Zealand press releases", "Discover the latest announcements from across Aotearoa New Zealand.");
}
export const dynamic = "force-dynamic";

type Story = {
  slug: string;
  title: string;
  summary: string | null;
  company: string;
  category: string;
  href: string;
  image?: { url: string; width: number; height: number; altText: string } | null;
  publishedAt?: string;
  sample?: boolean;
  demo?: boolean;
};

function publishedStory(release: Card): Story {
  return { ...release, category: "From the newsroom", href: "/press-releases/" + release.slug, demo: release.isDemo };
}

const examples: Story[] = sampleReleases.map(release => ({
  ...release,
  href: "/press-releases/samples/" + release.slug,
  image: { url: release.image, width: 1024, height: 1024, altText: release.alt },
  sample: true,
}));

type IconKind = "document" | "location" | "search" | "link" | "archive" | "share";
function Icon({ kind }: { kind: IconKind }) {
  return <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === "document" && <><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M8 12h8M8 16h6"/></>}
    {kind === "location" && <><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>}
    {kind === "search" && <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5M8 10.5h5M10.5 8v5"/></>}
    {kind === "link" && <><path d="m10 13 4-4M8 15l-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0M16 9l1-1a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0"/></>}
    {kind === "archive" && <><path d="M4 8h16v12H4zM3 3h18v5H3zM9 12h6"/></>}
    {kind === "share" && <><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.5 10.5 7-4M8.5 13.5l7 4"/></>}
  </svg>;
}

function SectionHeading({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return <div className={styles.sectionHeading}><p className={styles.eyebrow}>{eyebrow}</p><h2>{title}</h2><p>{children}</p></div>;
}

function StoryImage({ story, hero = false }: { story: Story; hero?: boolean }) {
  return story.image ? <Image src={story.image.url} width={story.image.width} height={story.image.height}
    alt={story.image.altText} unoptimized={!story.sample} loading={hero ? "eager" : "lazy"}
    sizes={hero ? "(max-width: 900px) 100vw, 45vw" : "(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 33vw"} />
    : <div className={styles.imagePlaceholder}><Icon kind="document"/></div>;
}

function Publisher({ story }: { story: Story }) {
  return <div className={styles.publisher}><span className={styles.publisherMark} aria-hidden="true">{story.company.slice(0, 1)}</span>
    <div><span>{story.company}</span><small>{story.sample ? "Fictional sample article" : story.demo ? "Demo content" : "Issuing organisation"}</small></div></div>;
}

function StoryCard({ story, sampleLink = false }: { story: Story; sampleLink?: boolean }) {
  return <article className={styles.compactCard}>
    <div className={styles.cardImage}><StoryImage story={story}/></div>
    <div className={styles.cardBody}><p className={styles.kicker}>{story.category}</p>
      <h3><Link prefetch={false} href={story.href} data-sample-release={sampleLink && story.sample ? story.slug : undefined}
        data-release={!story.sample ? story.slug : undefined}>{story.title}</Link></h3>
      <div className={styles.storyMeta}>{story.sample ? <span className={styles.sampleBadge}>Sample article</span>
        : <time dateTime={story.publishedAt}>{new Date(story.publishedAt!).toLocaleDateString("en-NZ", { day: "numeric", month: "short", year: "numeric", timeZone: "Pacific/Auckland" })}</time>}</div>
      <Publisher story={story}/>
    </div>
  </article>;
}

const fallbackDirectories = [
  { title: "Browse by Industry", kind: "industry", href: "/industries", icon: "document", names: ["Business", "Technology", "Finance", "Real Estate", "Construction", "Health", "Education", "Tourism", "Transport", "Agriculture", "Farming", "Retail", "Marketing", "Communications", "Software", "Government", "Energy", "Environment", "Media", "Entertainment"] },
  { title: "Browse by Cities", kind: "city", href: "/locations", icon: "location", names: ["Auckland", "Wellington", "Christchurch", "Hamilton", "Dunedin", "Tauranga", "Napier", "Palmerston North", "Invercargill", "Rotorua", "Queenstown", "Wanaka", "Taupo"] },
  { title: "Browse by Regions", kind: "region", href: "/locations", icon: "location", names: ["Waikato", "Canterbury", "Northland", "Bay of Plenty", "Taranaki", "Hawke’s Bay", "Manawatū-Whanganui", "Gisborne", "Tasman", "Nelson", "West Coast", "Otago", "Southland", "Marlborough", "Wellington", "Auckland"] },
] as const;

export default async function Home() {
  const [latest, featured, industries, locations] = await Promise.all([
    api<Results>("releases", new URLSearchParams({ limit: "12" })),
    api<Results>("featured", new URLSearchParams({ limit: "4" })),
    api<Category[]>("industries"),
    api<Category[]>("locations"),
  ]);
  const stories = latest.items.length ? latest.items.map(publishedStory) : examples;
  const spotlight = featured.items.length ? featured.items.map(publishedStory) : stories.slice(0, 4);
  const lead = stories[0];
  const recent = stories.length > 6 ? stories.slice(6, 12) : stories.slice(0, 6);

  return <div className={styles.home}><Header/>
    <main id="main-content" tabIndex={-1}>
      <section id="home" className={styles.hero} aria-labelledby="home-title"><div className={`${styles.container} ${styles.heroGrid}`}>
        <div className={styles.heroCopy}><p className={styles.eyebrow}>Publish. Be seen. Be trusted.</p>
          <h1 id="home-title">The Premier Press Release Distribution Service in New Zealand.</h1>
          <p className={styles.heroDescription}>Share your company updates through an editorial platform built for discovery. Give your business announcements a professional home and reach readers across Aotearoa New Zealand.</p>
          <div className={styles.actions}><Link prefetch={false} href="/client/start" className={styles.outlineButton}>Submit Press Release</Link><a href="#featured" className={styles.lightButton}>View Examples</a></div>
        </div>
        <article className={styles.heroPaper}><div className={styles.paperMasthead}><Image src="/assets/logo-tpr.png" width={180} height={60} alt="The Press Release"/>
          <span>{lead.sample ? "Sample edition" : "Latest announcement"}</span></div>
          <Link prefetch={false} href={lead.href} className={styles.heroImage} aria-label={`Read ${lead.title}`}><StoryImage story={lead} hero/></Link>
          <p className={styles.kicker}>{lead.category}</p><h2><Link prefetch={false} href={lead.href}>{lead.title}</Link></h2>
          <p className={styles.heroSummary}>{lead.summary}</p><Publisher story={lead}/>
        </article>
      </div></section>

      <section id="list-layout" className={styles.section} aria-labelledby="announcements-title"><div className={styles.container}>
        <div className={styles.sectionHeading}><p className={styles.eyebrow}>The newsroom</p><h2 id="announcements-title">All recent business announcements.</h2>
          <p>Browse the latest company updates, fresh ideas and business milestones from across New Zealand. Find the stories that matter to your industry and community.</p>
          {!latest.items.length && <p className={styles.sampleNote}>Explore our fictional sample articles while the newsroom grows. These are illustrative examples, not real announcements.</p>}</div>
        <div className={styles.announcementGrid}>{stories.slice(0, 6).map(story => <StoryCard key={story.slug} story={story} sampleLink/>)}</div>
        <div className={styles.centerAction}><Link prefetch={false} href="/press-releases" className={styles.primaryButton}>View All Announcements</Link></div>
      </div></section>

      <section className={styles.trustBand} aria-label="A platform for New Zealand announcements"><div className={styles.container}>
        <div className={styles.trustGrid}>{[["New Zealand", "A dedicated local platform"], ["Industries", "Find your field"], ["Newsrooms", "Updates from the source"], ["RSS feeds", "Follow the latest releases"]].map(([title, copy]) => <div key={title}><strong>{title}</strong><span>{copy}</span></div>)}</div>
        <Link prefetch={false} href="/client/start" className={styles.primaryButton}>Start Your Submission</Link>
      </div></section>

      <section id="featured" className={styles.section}><div className={styles.container}>
        <SectionHeading eyebrow={featured.items.length ? "Featured releases" : latest.items.length ? "From the newsroom" : "Sample releases"} title="Featured business announcements.">Explore business milestones, new ideas and company updates in a clear editorial format, with room for the details behind the headline.</SectionHeading>
        <div className={styles.featuredGrid}><article className={styles.featuredLead}><Link prefetch={false} href={spotlight[0].href} className={styles.featuredImage} aria-label={`Read ${spotlight[0].title}`}><StoryImage story={spotlight[0]}/></Link>
          <div className={styles.featuredBody}><p className={styles.kicker}>{spotlight[0].category}</p><h3><Link prefetch={false} href={spotlight[0].href}>{spotlight[0].title}</Link></h3><p>{spotlight[0].summary}</p><Publisher story={spotlight[0]}/></div></article>
          <div className={styles.featuredSide}>{spotlight.slice(1).map(story => <StoryCard key={story.slug} story={story}/>)}
            {spotlight.length === 1 && <div className={styles.featuredEmpty}><Icon kind="document"/><h3>Your next story starts here.</h3><p>Explore the archive or prepare an announcement in your publisher workspace.</p><Link prefetch={false} href="/client/start" className={styles.textLink}>Share your news</Link></div>}</div>
        </div><div className={styles.centerAction}><Link prefetch={false} href={featured.items.length ? "/featured" : "/press-releases"} className={styles.primaryButton}>{featured.items.length ? "View All Featured" : "Explore the Newsroom"}</Link></div>
      </div></section>

      <section id="sectors" className={`${styles.section} ${styles.navy}`}><div className={styles.container}>
        <SectionHeading eyebrow="Directories" title="Explore Announcements by Industry & Locations">Discover business announcements organised by industry, city and region. Follow the sectors and places that matter to you.</SectionHeading>
        <div className={styles.directoryGrid}>{fallbackDirectories.map(group => {
          const available = (group.kind === "industry" ? industries : locations).filter(item => item.kind === group.kind);
          const entries = available.length ? available.map(item => ({ name: item.name, href: group.href + "/" + item.slug }))
            : group.names.map(name => ({ name, href: "/press-releases?" + new URLSearchParams({ q: name }) }));
          return <div className={styles.directory} key={group.kind}><h3><Icon kind={group.icon}/>{group.title}</h3>
            <div className={styles.directoryScroll} tabIndex={0} role="region" aria-label={group.title}><ul>{entries.map(entry => <li key={entry.href}><Link prefetch={false} href={entry.href}>{entry.name}</Link></li>)}</ul></div>
            <Link prefetch={false} href={group.href} className={styles.directoryAll}>View all {group.kind === "industry" ? "industries" : group.kind === "city" ? "cities" : "regions"}</Link></div>;
        })}</div>
      </div></section>

      <section id="why-us" className={styles.section}><div className={styles.container}>
        <SectionHeading eyebrow="Why The Press Release?" title="Not Just News. A Purpose-Built Digital Publishing Platform.">A professional home for New Zealand businesses to share announcements, build their newsroom and make their stories easier to discover.</SectionHeading>
        <div className={styles.benefitsGrid}>{[
          { icon: "document", title: "Professional Publishing", copy: "Present your announcement in a clear editorial format, with your images, company details and media contact in one place." },
          { icon: "location", title: "Built for NZ Businesses", copy: "A platform centred on Aotearoa. Connect your news with the industries, regions and cities your organisation calls home." },
          { icon: "search", title: "Visibility-Focused", copy: "Give readers a searchable home for your updates through the archive, industry directories and company newsroom." },
        ].map(benefit => <article className={styles.benefitCard} key={benefit.title}><span className={styles.benefitIcon}><Icon kind={benefit.icon as IconKind}/></span><h3>{benefit.title}</h3><p>{benefit.copy}</p></article>)}</div>
        <div className={styles.centerAction}><Link prefetch={false} href="/client/start" className={styles.primaryButton}>Get Started Now</Link></div>
      </div></section>

      <section id="recent" className={`${styles.section} ${styles.black}`}><div className={styles.container}>
        <SectionHeading eyebrow={latest.items.length ? "Recent releases" : "Explore the possibilities"} title="Top Business Announcements.">Stay close to the stories shaping local business. Discover announcements from across the New Zealand business community.</SectionHeading>
        <div className={styles.recentGrid}>{recent.map(story => <StoryCard key={story.slug} story={story}/>)}</div>
      </div></section>

      <section id="process-redesign" className={styles.section}><div className={styles.container}>
        <SectionHeading eyebrow="Simple process" title="How it works">From your first draft to a published announcement, prepare your story in one workspace and submit it for editorial review.</SectionHeading>
        <ol className={styles.processGrid}>{[
          { title: "Submit Details", copy: "Create your publisher profile, prepare your announcement and add your approved images and media contact." },
          { title: "Editorial Review", copy: "Submit your draft for review. Follow its progress and respond to requested changes in your workspace." },
          { title: "Publish & Share", copy: "Once approved and published, your announcement appears in the archive, eligible newsroom and RSS feeds." },
        ].map((step, index) => <li key={step.title}><div className={styles.processCard}><span className={styles.stepNumber}><small>Step</small>0{index + 1}</span><Icon kind={index === 0 ? "document" : index === 1 ? "search" : "share"}/><h3>{step.title}</h3><p>{step.copy}</p></div></li>)}</ol>
        <div className={styles.centerAction}><Link prefetch={false} href="/client/start" className={styles.primaryButton}>Submit Your First Announcement</Link></div>
      </div></section>

      <section id="value-prop-modern" className={`${styles.section} ${styles.navy}`}><div className={`${styles.container} ${styles.valueGrid}`}>
        <div className={styles.valueIntro}><p className={styles.eyebrow}>Value proposition</p><h2>A Searchable Home for New Zealand Business News.</h2><p>Make your announcements easier to find, read and share. A considered editorial layout puts your story and your organisation in focus.</p><Link prefetch={false} href="/how-it-works" className={styles.primaryButton}>Explore How It Works</Link></div>
        <div className={styles.valueCards}>{[
          { icon: "link", title: "Industry Connections", copy: "Organise your announcements by industry so readers can explore the fields that interest them." },
          { icon: "archive", title: "An Editorial Home", copy: "Give each published announcement its own page, with a clear headline, date and company details." },
          { icon: "share", title: "RSS Discovery", copy: "Published releases are available through feeds for the newsroom and eligible categories." },
          { icon: "document", title: "Clear Article Structure", copy: "Present your story with readable headings, supporting images and useful media information." },
          { icon: "location", title: "Company Newsrooms", copy: "Bring an eligible organisation’s published announcements together in a dedicated newsroom." },
          { icon: "search", title: "Searchable Announcements", copy: "Help readers find your updates by keyword, company, industry, region or city." },
        ].map(item => <article key={item.title}><Icon kind={item.icon as IconKind}/><h3>{item.title}</h3><p>{item.copy}</p></article>)}</div>
      </div></section>

      <section id="submit" className={`${styles.section} ${styles.submission}`}><div className={styles.container}>
        <p className={styles.eyebrow}>Your next chapter starts here</p><h2>Ready to Share Your Story?</h2><p>Bring your business announcement to a platform built for New Zealand. Prepare your release and submit it to our editorial team.</p>
        <div className={styles.actions}><Link prefetch={false} href="/contact" className={styles.secondaryButton}>Contact the Newsdesk</Link><Link prefetch={false} href="/client/start" className={styles.primaryButton}>Start Your Submission</Link></div>
      </div></section>
    </main><Footer/>
    <a href="#home" className={styles.backToTop} aria-label="Back to top">Top</a>
  </div>;
}
