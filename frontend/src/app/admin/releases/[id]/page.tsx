import RichCopy from "@/components/RichCopy";
import {convert,type Rich,type Suggestion} from "../../../../../../backend/src/releases/format";
import {notFound,redirect} from 'next/navigation';
import Link from 'next/link';
import Icon from '@/components/Icon';
import ArticleContent from '@/components/ArticleContent';
import ReviewActions from '@/components/ReviewActions';
import {staffRead} from '@/lib/staff-server';
import {articleKey,statusLabel,type Status} from '@/lib/releases';
import type {PublicImage} from '@/lib/media-types';
import {withStaffRead} from '@/components/RequestNotice';
type Snapshot={content?:{title?:string;summary?:string;body?:string;bodyRich?:Rich;byline?:string;location?:string};contact?:{name?:string;email?:string;phone?:string};boilerplate?:string;boilerplateRich?:Rich;seo?:{title?:string;description?:string};slug?:string};
type Categories={industries:string[];region:string|null;city:string|null;topics:string[];tags:string[]};
type Version={id:string;number:number;submittedAt:string;snapshot:Snapshot;classification:Categories;media:{images:(Omit<PublicImage,'publicId'>&{id:string})[];videoUrl:string|null}};
function Classification({value}:{value:Categories}){
  return <dl><dt>Industries</dt><dd>{value.industries.join(', ')||'Not recorded'}</dd><dt>Region and city</dt><dd>{[value.region,value.city].filter(Boolean).join(' · ')||'Not recorded'}</dd><dt>Topics</dt><dd>{value.topics.join(', ')||'None selected'}</dd><dt>Tags</dt><dd>{value.tags.join(', ')||'None selected'}</dd></dl>;
}
type Detail={id:string;slug:string;title:string;status:Status;revision:number;featured:boolean;company:{name:string;verificationStatus:string};assignee:{id:string;name:string}|null;administrator:boolean;versions:Version[];history:{id:string;decision:string;comment:string|null;suggestion?:Suggestion;versionId:string;createdAt:string;reviewer:{name:string}}[];jobs:{id:string;state:string;attempts:number;error:string|null;scheduledAt:string;timezone:string}[];schedule:{scheduledAt:string;timezone:string}|null};
const timeFormat=new Intl.DateTimeFormat('en-NZ',{timeZone:'Pacific/Auckland',dateStyle:'medium',timeStyle:'short'});
const stamp=(time:string)=>timeFormat.format(new Date(time));
const blocks=(v:Version)=>{
  const content=v.snapshot.content;
  return (content?.bodyRich??convert(content?.body??'',true)).doc.content??[];
};
export default withStaffRead(async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{version?:string;compare?:string}>}){
  const {id}=await params,{version,compare}=await searchParams;
  if(!articleKey.test(id))notFound();
  const [r,context]=await Promise.all([
    staffRead<Detail>('releases/'+id),
    staffRead<{userId:string;passwordOnlyAdmin:boolean}>('context'),
  ]);
  const selected=r.versions.find(v=>v.id===version||String(v.number)===version);
  const v=selected??r.versions[0];
  const comparison=r.versions.find(p=>String(p.number)===compare&&p!==v);
  if(id!==r.slug || (version!==undefined&&version!==String(selected?.number)) || (compare!==undefined&&!comparison)) {
    const query=new URLSearchParams();
    if(selected)query.set('version',String(selected.number));
    if(comparison)query.set('compare',String(comparison.number));
    redirect('/admin/releases/'+r.slug+(query.size?'?'+query:''));
  }
  const previous=comparison??r.versions.find(p=>p.number===(v?.number??0)-1);
  const versions=previous&&v?[previous,v]:[];
  const contents=versions.map(blocks);
  const versionNumbers=new Map(r.versions.map(item=>[item.id,item.number]));
  return <section className="admin-release-detail"><p className="admin-back-link"><Link prefetch={false} href="/admin/review"><Icon name="arrow-left" size={16}/>Back to review queue</Link></p><header className="admin-release-heading"><h2>{r.title}</h2><div className="review-summary"><span className="status-chip" data-status={r.status}>{statusLabel[r.status]}</span><span>{r.company.name} · {r.company.verificationStatus}</span><span>Reviewer: {r.assignee?.name??'Unassigned'}</span></div>
    {v&&v.id===r.versions[0].id&&<div className="review-shortcuts">
      {['Submitted','Resubmitted','InReview','Approved','Scheduled'].includes(r.status)&&
        <a href="#review-actions">{r.status==='InReview'?'Go to approval checklist':['Approved','Scheduled'].includes(r.status)?'Go to publication':'Go to review actions'}</a>}
      {r.administrator&&<Link prefetch={false} href={'/admin/articles/'+r.slug}>Read &amp; edit</Link>}
    </div>}
    </header>
    {r.schedule&&<p className="notice">Scheduled: {stamp(r.schedule.scheduledAt)} Pacific/Auckland · stored zone {r.schedule.timezone} · {r.schedule.scheduledAt}</p>}
    {!v?<p>This release has no submitted version.</p>:<><form key={v.id} className="archive-filters"><label>Submitted version<select name="version" defaultValue={v.number}>{r.versions.map(v=><option key={v.id} value={v.number}>Version {v.number}</option>)}</select></label>{r.versions.length>1&&<label>Compare with<select name="compare" defaultValue={compare??''}><option value="">Previous version</option>{r.versions.map(p=><option key={p.id} value={p.number}>Version {p.number}</option>)}</select></label>}<button>View version</button></form><p>Version {v.number} · Submitted {stamp(v.submittedAt)} Pacific/Auckland</p>
    <div className="review-layout"><div><ArticleContent title={v.snapshot.content?.title??r.title} summary={v.snapshot.content?.summary??null} body={v.snapshot.content?.body??null} bodyRich={v.snapshot.content?.bodyRich} media={v.media}/>
      <details><summary>Submitted details and contact</summary><dl><dt>Byline</dt><dd>{v.snapshot.content?.byline||'Not recorded'}</dd><dt>Location line</dt><dd>{v.snapshot.content?.location||'Not recorded'}</dd><dt>Contact</dt><dd>{v.snapshot.contact?.name} · {v.snapshot.contact?.email} · {v.snapshot.contact?.phone}</dd><dt>Boilerplate</dt><dd><RichCopy text={v.snapshot.boilerplate||'Not recorded'} rich={v.snapshot.boilerplateRich} profile="light"/></dd><dt>SEO title</dt><dd>{v.snapshot.seo?.title||'Use release title'}</dd><dt>SEO description</dt><dd>{v.snapshot.seo?.description||'Use release summary'}</dd><dt>Permanent slug</dt><dd>{r.slug}</dd></dl><Classification value={v.classification}/></details>
      {previous&&<details><summary>Compare version {previous.number} with version {v.number}</summary><div className="comparison-grid">{versions.map((p,column)=><section key={p.id}><h3>Version {p.number}</h3><h4>{p.snapshot.content?.title||'Untitled submission'}</h4><p>{p.snapshot.content?.summary}</p><div>{contents[column].map((node,i)=>{
        const changed=JSON.stringify(contents[1-column]?.[i])!==JSON.stringify(node);
        const block=<RichCopy profile="story" text="" images={p.media.images} rich={{contentFormat:1,doc:{type:"doc",content:[node]}}}/>;
        return <div key={i}>{changed?(p===v?<ins className="rich-diff">{block}</ins>:<del className="rich-diff">{block}</del>):block}</div>;
      })}</div><Classification value={p.classification}/><p>SEO title: {p.snapshot.seo?.title||'Use release title'}</p><p>SEO description: {p.snapshot.seo?.description||'Use release summary'}</p><h4>Submitted images</h4>{p.media.images.length?<ul>{p.media.images.map(image=><li key={image.id}>{image.altText} · {image.caption} · {image.credit}</li>)}</ul>:<p>No submitted images.</p>}</section>)}</div></details>}
    </div>{v.id===r.versions[0].id?<ReviewActions key={r.id+':'+r.revision} userId={context.userId} passwordOnlyAdmin={context.passwordOnlyAdmin} verified={r.company.verificationStatus==='verified'} id={r.id} status={r.status} revision={r.revision} versionId={v.id} assigneeId={r.assignee?.id??null} administrator={r.administrator} featured={r.featured}/>:<aside className="notice"><p>Historical version. Review actions apply only while viewing the latest submission.</p><Link href={'/admin/releases/'+r.slug}>View latest submitted version</Link></aside>}</div></>}
    {!!r.jobs?.length&&<details><summary>Publication jobs and retries</summary><ul>{r.jobs.map(j=><li key={j.id}><p>{j.state} · {j.attempts} attempts · {stamp(j.scheduledAt)} Pacific/Auckland · {j.timezone}</p>{j.error&&<p>{j.error}</p>}</li>)}</ul><p>Pending work is reconciled by the worker. Publish now retries a currently approved scheduled release.</p></details>}
    <section className="admin-review-history"><h3>Review history</h3>{!r.history.length?<p>No review records yet.</p>:<ol className="review-timeline">{r.history.map(h=><li key={h.id}><p><strong>{h.decision}</strong> · {h.reviewer.name} · Version {versionNumbers.get(h.versionId)} · {stamp(h.createdAt)} Pacific/Auckland</p><p className="plain-copy">{h.comment}</p>{h.suggestion&&<p><del>{h.suggestion.quote}</del> → <ins>{h.suggestion.replacement}</ins></p>}</li>)}</ol>}</section>
  </section>;
});
