import { releaseData, releaseMediaData } from "@/lib/client-release-server";
import ArticleContent from "@/components/ArticleContent";
export const metadata = {
  title: "Private release preview",
  robots: { index: false, follow: false },
};
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = (await params).id;
  const r = await releaseData(id, "/preview");
  const media = await releaseMediaData(r.id);
  return (
    <section>
      <p role="note">{r.status === "Published" ? "Published article" : "Preview - not published"}</p>
      <h2>{r.title || "Untitled release"}</h2>
      <p>{r.company}</p>
      <ArticleContent
        title={r.title || "Untitled release"}
        summary={r.summary}
        body={r.body}
        bodyRich={r.bodyRich}
        media={{ images: media.images, videoUrl: media.videoUrl }}
      />
    </section>
  );
}
