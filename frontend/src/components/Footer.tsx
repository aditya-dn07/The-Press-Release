import Link from "next/link";

const groups = [
  {title:'Explore',links:{'/press-releases':'Latest releases','/featured':'Featured','/industries':'Industries','/locations':'Locations','/feed.xml':'RSS feed'}},
  {title:'For organisations',links:{'/publisher/start':'Submit a release','/how-it-works':'How it works','/why-us':'Why us','/pricing':'Packages & pricing'}},
  {title:'Resources',links:{'/editorial-guidelines':'Editorial guidelines','/faqs':'FAQs','/contact':'Contact us','/terms':'Terms','/privacy':'Privacy'}},
];
export default function Footer() {
  return <footer className="press-footer"><div className="press-width">
    <div className="footer-top"><div className="footer-brand"><Link prefetch={false} href="/" className="footer-wordmark">The <span>Press Release</span><i aria-hidden="true">.</i></Link>
      <p>New Zealand stories.<br/>A place to be heard.</p><span className="footer-edition">PUBLISH. BE SEEN. BE TRUSTED.</span></div>
      <nav aria-label="Footer navigation">{groups.map(group=><div className="footer-link-group" key={group.title}><h2>{group.title}</h2>
        {Object.entries(group.links).map(([href,label])=><Link key={href} href={href} prefetch={false}>{label}</Link>)}</div>)}</nav>
    </div><div className="footer-base"><span>The Press Release · Aotearoa New Zealand</span><span>Announcements, in one place.</span></div>
  </div></footer>;
}
