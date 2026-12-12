import Image from "next/image";
import Link from "next/link";
import {AccountMenu} from "./ReaderSession";

export default function Header() {
  return <><a className="skip-link" href="#main-content">Skip to content</a><header className="mast"><div className="mast-inner">
    <Link prefetch={false} href="/" aria-label="The Press Release home"><Image src="/assets/logo-tpr.png" width={180} height={60} alt="The Press Release" priority /></Link>
    <nav aria-label="Main navigation"><Link prefetch={false} href="/press-releases">Latest</Link><Link prefetch={false} href="/featured">Featured</Link>
      <Link prefetch={false} href="/industries">Industry</Link><Link prefetch={false} href="/locations">Location</Link></nav>
    <form action="/press-releases" role="search"><label className="sr-only" htmlFor="header-search">Search releases</label>
      <input id="header-search" type="search" name="q" maxLength={160} placeholder="Search releases" /><button>Search</button></form>
    <Link prefetch={false} className="submit-link" href="/client/start">Submit Release</Link>
    <AccountMenu/>
  </div></header></>;
}
