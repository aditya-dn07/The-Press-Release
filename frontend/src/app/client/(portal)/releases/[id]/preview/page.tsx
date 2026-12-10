import { releaseData } from "@/lib/client-release-server";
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
  const r = await releaseData((await params).id);
  return (
    <section>
      <p role="note">Preview - not published</p>
      <h2>{r.title || "Untitled release"}</h2>
      <p>{r.company}</p>
      <ArticleContent
        title={r.title || "Untitled release"}
        summary={r.summary}
        body={r.body}
      />
    </section>
  );
}
