import Image from "next/image";
import Link from "next/link";
import {discoveryMeta} from "@/lib/seo";
import {api,type Results} from "@/lib/public-api";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {Cards} from "@/components/ReleaseList";
import SampleReleases from '@/components/SampleReleases';
import {sampleReleases} from '@/lib/sample-releases';

export async function generateMetadata(){return discoveryMeta("/","New Zealand press releases","Discover the latest announcements from across Aotearoa New Zealand.");}
export const dynamic="force-dynamic";
export default async function Home() {
  const [latest,featured]=await Promise.all(["releases","featured"].map(path=>api<Results>(path,new URLSearchParams({limit:"3"}))));
  const lead=latest.items[0], sample=sampleReleases[0];
  const story=lead?{title:lead.title,image:lead.image,href:'/press-releases/'+lead.slug,label:lead.isDemo?'Demo content':'From the newsroom',company:lead.company}
    :{title:sample.title,image:{url:sample.image,width:1024,height:1024,altText:sample.alt},href:'/press-releases/samples/'+sample.slug,label:'Fictional sample article',company:sample.category};
  return <><Header/><main id="main-content" tabIndex={-1} className="home-main press-main">
    <section className="home-hero press-width" aria-labelledby="home-title">
      <div className="hero-editorial"><p className="editorial-eyebrow"><span className="edition-dot" aria-hidden="true"/> New Zealand press releases</p>
        <h1 id="home-title">Good stories<br/>deserve to<br/>be <em>seen.</em></h1>
        <p className="hero-deck">Discover the announcements shaping Aotearoa. A home for business news, fresh ideas and the people moving New Zealand forward.</p>
        <div className="hero-actions"><Link prefetch={false} href="/press-releases" className="editorial-button">Explore releases <span aria-hidden="true">↗</span></Link>
          <Link prefetch={false} href="/client/start" className="editorial-text-link">Share your story <span aria-hidden="true">→</span></Link></div>
        <div className="hero-footnote"><span className="hero-line" aria-hidden="true"/><span>Local voices. New perspectives.</span></div>
      </div>
      <div className="hero-story"><Link href={story.href} prefetch={false} className="hero-story-link">
        {story.image?<Image src={story.image.url} width={story.image.width} height={story.image.height} alt={story.image.altText} unoptimized={!!lead} priority sizes="(max-width: 900px) 100vw, 50vw"/>:<div className="hero-story-placeholder" aria-hidden="true"/>}
        <span className="hero-story-label">{story.label}</span><div className="hero-story-copy"><span>{story.company}</span><h2>{story.title}</h2><span className="hero-read">Read the story <span aria-hidden="true">↗</span></span></div>
      </Link></div>
    </section>
    <div className="explore-band"><nav className="press-width" aria-label="Explore the newsroom"><span>Find your perspective</span>
      {([['/press-releases','Latest news'],['/featured','Featured stories'],['/industries','By industry'],['/locations','Across New Zealand']] as const).map(([href,label])=><Link key={href} prefetch={false} href={href}>{label}<span aria-hidden="true">↗</span></Link>)}</nav></div>
    <div className="press-width home-content">
      {latest.items.length?<section className="home-latest"><div className="editorial-section-head"><div><p className="editorial-eyebrow">The newsroom</p><h2>Latest announcements</h2></div><Link prefetch={false} href="/press-releases" className="editorial-text-link">View all releases <span aria-hidden="true">→</span></Link></div><Cards items={latest.items}/></section>
        :<SampleReleases />}
      {featured.items.length>0&&<section><div className="editorial-section-head"><div><p className="editorial-eyebrow">In the spotlight</p><h2>Featured releases</h2></div><Link prefetch={false} href="/featured" className="editorial-text-link">View featured <span aria-hidden="true">→</span></Link></div><Cards items={featured.items}/></section>}
      <section className="publisher-callout"><div><p className="editorial-eyebrow">For New Zealand organisations</p><h2>Your next chapter.<br/>Your next announcement.</h2><p>Bring your organisation’s news to a place built for discovery.</p></div>
        <div className="publisher-actions"><Link prefetch={false} href="/client/start" className="editorial-button light">Submit a release <span aria-hidden="true">↗</span></Link><Link prefetch={false} href="/how-it-works">Explore how it works <span aria-hidden="true">→</span></Link></div></section>
      <section className="discovery-section" aria-labelledby="discovery-heading"><div className="editorial-section-head"><div><p className="editorial-eyebrow">A better way to discover</p><h2 id="discovery-heading">Stay close to the story.</h2></div></div>
        <div className="discovery-grid">{[
          {n:'01',title:'Explore your industry',copy:'From technology to the primary sector. Find announcements in the fields that matter to you.',href:'/industries',link:'Browse industries'},
          {n:'02',title:'See what’s happening locally',copy:'Discover announcements by region and city, from communities across Aotearoa.',href:'/locations',link:'Explore locations'},
          {n:'03',title:'Keep your reading together',copy:'Sign in to save releases and manage the organisations and topics you follow.',href:'/reader',link:'Your reading space'},
        ].map(item=><article key={item.n}><span className="discovery-number">{item.n}</span><h3>{item.title}</h3><p>{item.copy}</p><Link prefetch={false} href={item.href}>{item.link} <span aria-hidden="true">↗</span></Link></article>)}</div>
      </section>
    </div>
  </main><Footer/></>;
}
