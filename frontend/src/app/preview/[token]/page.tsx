import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { apiOrigin } from "@/lib/public-api";
import { hostedTicket, gatewayHeaders } from "@/lib/hosted-gateway";
import ArticleContent from "@/components/ArticleContent";
import { previewClient } from "@/lib/preview-entry";
import type { SharePage } from "@/lib/share-types";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Private share preview",
  robots: { index: false, follow: false },
};
const readHosted = cache(async (ticket: string, client: string): Promise<SharePage | null> => {
  const path = '/internal/preview-ticket/' + ticket;
  const response = await fetch(apiOrigin() + path, { cache: 'no-store', redirect: 'error',
    headers: gatewayHeaders('GET', path, client), signal: AbortSignal.timeout(8000) });
  return response.ok ? await response.json() as SharePage : null;
});
export default async function Page() {
  const h = await headers();
  let data: SharePage | null | undefined;
  if (process.env.VERCEL === '1') {
    const entry = hostedTicket(h);
    if (!entry) notFound();
    data = await readHosted(entry.ticket, entry.client);
  } else {
    if (!previewClient(h)) notFound();
    const store = (globalThis as unknown as Record<symbol, Map<string, SharePage>>)[Symbol.for("tpr.preview.responses")];
    data = store?.get(h.get("x-preview-ticket") ?? "");
  }
  if (!data) notFound();
  return (
    <main className="container" style={{ padding: "2rem 1rem" }}>
      <p role="note">Preview - not published</p>
      <h1>{data.title || "Untitled release"}</h1>
      <p>{data.company}</p>
      {(data.byline || data.location) && (
        <p>{[data.byline, data.location].filter(Boolean).join(" · ")}</p>
      )}
      <ArticleContent
        title={data.title || "Untitled release"}
        summary={data.summary}
        body={data.body}
        bodyRich={data.bodyRich}
        media={data.media}
      />
    </main>
  );
}
