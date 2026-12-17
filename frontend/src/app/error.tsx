"use client";
import PublicPage from "@/components/PublicPage";
export default function ErrorPage({retry}:{retry:()=>void}){return <PublicPage title="Page temporarily unavailable"><p>The request could not be completed.</p><button onClick={retry}>Try again</button></PublicPage>;}
