import Image from 'next/image';
import Link from 'next/link';
import {sampleReleases} from '@/lib/sample-releases';

export default function SampleReleases({exclude}: {exclude?: string}) {
  return <section aria-labelledby="sample-releases-heading">
    <h2 id="sample-releases-heading">{exclude ? 'More sample articles' : 'Sample press releases'}</h2>
    <p className="sample-explanation">Fictional examples to explore. These are not real announcements.</p>
    <div className="press-grid">
      {sampleReleases.filter(article => article.slug !== exclude).map(article => <article className="press-card" key={article.slug}>
        <Image src={article.image} width={1024} height={1024} alt={article.alt} className="card-image"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
        <div className="card-copy">
          <span className="demo-badge">Sample article</span>
          <p className="card-meta">{article.category}</p>
          <h3 className="sample-card-title"><Link prefetch={false} data-sample-release={article.slug}
            href={'/press-releases/samples/' + article.slug}>{article.title}</Link></h3>
          <p>{article.summary}</p>
        </div>
      </article>)}
    </div>
  </section>;
}
