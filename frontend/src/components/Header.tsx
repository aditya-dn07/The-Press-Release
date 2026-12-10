import Image from "next/image";
import Link from "next/link";

export default function Header() {
  return <header className="mast"><div className="mast-inner">
    <Link href="/" aria-label="The Press Release home"><Image src="/assets/logo-tpr.png" width={180} height={60} alt="The Press Release" priority /></Link>
    <nav aria-label="Main navigation"><Link href="/press-releases">Latest</Link><Link href="/featured">Featured</Link>
      <Link href="/industries">Industry</Link><Link href="/locations">Location</Link></nav>
    <form action="/press-releases" role="search"><label className="sr-only" htmlFor="header-search">Search releases</label>
      <input id="header-search" type="search" name="q" maxLength={160} placeholder="Search releases" /><button>Search</button></form>
    <Link className="submit-link" href="/how-it-works">Submit Release</Link>
  </div></header>;
}
