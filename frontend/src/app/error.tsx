"use client";
import PublicPage from "@/components/PublicPage";
export default function ErrorPage({reset}:{reset:()=>void}){return <PublicPage title="Page temporarily unavailable"><p>The request could not be completed.</p><button onClick={reset}>Try again</button></PublicPage>;}
