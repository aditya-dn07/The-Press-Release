import { headers } from "next/headers";
import { notFound } from "next/navigation";
import ArticleContent from "@/components/ArticleContent";
import { previewClient } from "@/lib/preview-entry";
import type { SharePage } from "@/lib/share-types";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Private share preview",
  robots: { index: false, follow: false },
};
export default async function Page() {
  const h = await headers();
  if (!previewClient(h)) notFound();
  const store = (
    globalThis as unknown as Record<symbol, Map<string, SharePage>>
  )[Symbol.for("tpr.preview.responses")];
  const data = store?.get(h.get("x-preview-ticket") ?? "");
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
        media={data.media}
      />
    </main>
  );
}
