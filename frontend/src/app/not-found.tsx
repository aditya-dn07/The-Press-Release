import Link from "next/link";
import PublicPage from "@/components/PublicPage";
export default function NotFound(){return <PublicPage title="Page not found"><p>This page is unavailable.</p><Link prefetch={false} href="/press-releases">Browse releases</Link></PublicPage>;}
