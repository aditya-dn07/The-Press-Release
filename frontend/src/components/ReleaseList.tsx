import Link from "next/link";
import ReleaseImage from "./ReleaseImage";
import {
  parameters,
  type Card,
  type Query,
  type Results,
} from "@/lib/public-api";
import { ReleaseDate, Pending } from "./ReleaseNavigation";
import { SaveGroup, SaveButton } from "./ReaderButtons";

export function DemoBadge() {
  return <span className="demo-badge">Demo content</span>;
}
function highlight(text:string,keyword:string){
  if(!keyword)return text;
  const words=new Set(keyword.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean));
  return text.split(/([\p{L}\p{N}]+)/u).map((part,index)=>words.has(part.toLowerCase())?<mark key={index}>{part}</mark>:part);
}
export function Cards({ items,keyword="" }: { items: Card[];keyword?:string }) {
  if (!items.length)
    return <p className="archive-empty">No releases match this selection.</p>;
  const placeholder = <div aria-hidden="true" className="press-placeholder" />;
  return (
    <SaveGroup slugs={items.map((r) => r.slug)}>
      <div className="press-grid">
        {items.map((r) => (
          <article key={r.slug} className="press-card">
            {r.image ? (
              <ReleaseImage
                fallback={placeholder}
                unoptimized
                src={r.image.url}
                width={r.image.width}
                height={r.image.height}
                alt={r.image.altText}
                loading="lazy"
                decoding="async"
                className="card-image"
              />
            ) : placeholder}
            <div className="card-copy">
              <p className="card-meta">
                {highlight(r.company,keyword)} · <ReleaseDate value={r.publishedAt} />
              </p>
              <h2>
                <Link
                  data-release={r.slug}
                  href={"/press-releases/" + r.slug}
                  prefetch={false}
                >
                  {highlight(r.title,keyword)}
                  <Pending />
                </Link>
              </h2>
              {r.isDemo && <DemoBadge />}
              {r.summary && <p>{highlight(r.summary,keyword)}</p>}
              <SaveButton slug={r.slug} />
            </div>
          </article>
        ))}
      </div>
    </SaveGroup>
  );
}
export function Pages({
  data,
  path,
  query,
}: {
  data: Results;
  path: string;
  query: Query;
}) {
  const href = (token: string) => {
    const p = parameters(query);
    p.set("page", token);
    return path + "?" + p;
  };
  return (
    <nav className="archive-pages" aria-label="Release pages">
      {data.previous && (
        <Link prefetch={false} href={href(data.previous)} rel="prev">
          Previous page
          <Pending />
        </Link>
      )}
      {data.next && (
        <Link prefetch={false} href={href(data.next)} rel="next">
          Next page
          <Pending />
        </Link>
      )}
    </nav>
  );
}
