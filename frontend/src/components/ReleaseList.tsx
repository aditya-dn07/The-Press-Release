import Link from "next/link";
import Image from "next/image";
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
export function Cards({ items }: { items: Card[] }) {
  if (!items.length)
    return <p className="archive-empty">No releases match this selection.</p>;
  return (
    <SaveGroup slugs={items.map((r) => r.slug)}>
      <div className="press-grid">
        {items.map((r) => (
          <article key={r.slug} className="press-card">
            {r.image ? (
              <Image
                unoptimized
                src={r.image.url}
                width={r.image.width}
                height={r.image.height}
                alt={r.image.altText}
                loading="lazy"
                decoding="async"
                className="card-image"
              />
            ) : (
              <div aria-hidden="true" className="press-placeholder" />
            )}
            <div className="card-copy">
              <p className="card-meta">
                {r.company} · <ReleaseDate value={r.publishedAt} />
              </p>
              <h2>
                <Link
                  data-release={r.slug}
                  href={"/press-releases/" + r.slug}
                  prefetch={false}
                >
                  {r.title}
                  <Pending />
                </Link>
              </h2>
              {r.isDemo && <DemoBadge />}
              {r.summary && <p>{r.summary}</p>}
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
