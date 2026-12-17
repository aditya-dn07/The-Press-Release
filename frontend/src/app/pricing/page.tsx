import ManagedPage from "@/components/ManagedPage";
export default function Page(){return <ManagedPage name="pricing"><Original/></ManagedPage>;}
import PublicPage from "@/components/PublicPage";
import Link from 'next/link';
function Original(){return <PublicPage title="Make room for your next story." intro="Publishing packages and pricing for New Zealand organisations.">
  <section className="pricing-announcement"><span className="status-chip">Details coming soon</span><h2>A clear path to publication.</h2><p>Publishing packages and prices are to be announced.</p><p>Explore the publishing process or contact the team with your questions.</p><div className="hero-actions"><Link prefetch={false} href="/contact" className="editorial-button">Contact the team</Link><Link prefetch={false} href="/how-it-works" className="editorial-text-link">How it works</Link></div></section>
</PublicPage>;}
