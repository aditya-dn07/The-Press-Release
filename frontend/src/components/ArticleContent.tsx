import "server-only";
import { renderBody } from "../../../backend/src/releases/format";
export default function ArticleContent({
  title,
  summary,
  body,
}: {
  title: string;
  summary: string | null;
  body: string | null;
}) {
  return (
    <article aria-label={title} className="story">
      <div className="press-placeholder story-art" aria-hidden="true" />
      <p className="press-intro">{summary}</p>
      <div dangerouslySetInnerHTML={{ __html: renderBody(body ?? "") }} />
    </article>
  );
}
