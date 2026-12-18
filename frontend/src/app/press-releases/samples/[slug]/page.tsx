import Link from 'next/link';
import {notFound} from 'next/navigation';
import ArticleContent from '@/components/ArticleContent';
import PublicPage from '@/components/PublicPage';
import SampleReleases from '@/components/SampleReleases';
import {sampleRelease} from '@/lib/sample-releases';
import {api,PublicApiError} from '@/lib/public-api';
import {meta} from '@/lib/seo';
import {withPublicRateLimit} from '@/components/RequestNotice';

type Props = {params: Promise<{slug: string}>};
async function checkEdition(){
  if(!(await api<{demo:boolean}>('edition')).demo)notFound();
}
export async function generateMetadata({params}: Props) {
  const article = sampleRelease((await params).slug);
  if (!article) notFound();
  try {await checkEdition();}
  catch(error){if(!(error instanceof PublicApiError)||error.status!==429)throw error;}
  return meta('/press-releases/samples/' + article.slug, 'Sample: ' + article.title, article.summary, true, true);
}
export default withPublicRateLimit(async function SampleArticle({params}: Props) {
  await checkEdition();
  const article = sampleRelease((await params).slug);
  if (!article) notFound();
  return <PublicPage title={'Sample: ' + article.title}>
    <p className="sample-notice" role="note"><strong>Fictional sample article.</strong> This example does not describe a real organisation, product launch or event.</p>
    <p className="card-meta">{article.company} · {article.category}</p>
    <ArticleContent title={article.title} summary={article.summary} body={article.body} media={{
      images: [{publicId: 'sample-' + article.slug, altText: article.alt, caption: 'Illustrative sample artwork; not a photograph of the fictional announcement.',
        credit: '', position: 0, hero: true, variants: {hero: {url: article.image, width: 1024, height: 1024}}}],
      videoUrl: null,
    }} />
    <p><Link prefetch={false} href="/press-releases">Back to press releases</Link></p>
    <SampleReleases exclude={article.slug} />
  </PublicPage>;
});
