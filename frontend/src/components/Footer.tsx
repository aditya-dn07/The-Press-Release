import Link from "next/link";

export default function Footer() {
  return <footer className="press-footer"><div className="press-width">
    <p>The Press Release</p><nav aria-label="Footer navigation">
      {Object.entries({"/press-releases":"Latest releases","/featured":"Featured","/industries":"Industries","/locations":"Locations",
        "/feed.xml":"RSS","/how-it-works":"How it works","/why-us":"Why us","/pricing":"Pricing","/faqs":"FAQs",
        "/contact":"Contact","/editorial-guidelines":"Editorial guidelines","/terms":"Terms","/privacy":"Privacy"}).map(([href,label])=>
        <Link key={href} href={href} prefetch={false}>{label}</Link>)}
    </nav></div></footer>;
}
