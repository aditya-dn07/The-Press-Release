import Link from "next/link";
import { notFound } from "next/navigation";
import { staffRead } from "@/lib/staff-server";
import { statuses, statusLabel, type Status } from "@/lib/releases";
import { ReleaseDate } from "./ReleaseNavigation";
import AddPublisher from "./AddPublisher";
import { ArticleReviewLink, SubmissionHint } from "./ArticleReviewLink";
import Icon from "./Icon";
import styles from "./Directory.module.css";

type Filters = Record<string,string|string[]|undefined>;
export type DirectoryProps = {searchParams:Promise<Filters>};
type Organisation = {id:string;name:string};
type Member = {role:string;user:{name:string;email:string;status:string}};
type Publisher = Organisation & {
  createdAt:string;verificationStatus:string;memberships:Member[];_count:{releaseRows:number};
  slug:string|null;newsroomActive:boolean;newsroomSuspended:boolean;
};
type Row = {id:string;title:string;status:Status;organisation:Organisation;own:boolean;updatedAt:string;slug:string};
type Results = {items:(Row|Publisher)[];total:number;page:number;pages:number;organisation?:Organisation|null};
const labels:Record<string,string> = {verified:"Verified",unverified:"Unverified",pending_verification:"Pending review",denied:"Denied",suspended:"Suspended"};
const publisherLink=(id:string)=>"/admin/articles?publisher="+id;
const count=(n:number,label:string)=>n+" "+label+(n===1?"":"s");

function PublisherRow({row}:{row:Publisher}) {
  const owner=row.memberships.find(member=>member.role==="client_owner");
  const others=row.memberships.filter(member=>member!==owner);
  return <article className={styles.row}>
    <div>
      <h3><Link prefetch={false} href={publisherLink(row.id)}>{row.name}</Link></h3>
      <span className={styles.meta}>Joined <ReleaseDate value={row.createdAt}/></span>
      {row.newsroomActive&&!row.newsroomSuspended&&row.verificationStatus==="verified"&&row.slug&&
        <Link className={styles.subLink} href={"/newsroom/"+row.slug}>Public newsroom</Link>}
    </div>
    <div>
      {owner?<><strong>{owner.user.name}</strong> <span className={styles.meta}>Owner · {owner.user.status}</span>
        <div className={styles.email}>{owner.user.email}</div></>:<span>No active owner</span>}
      {others.length>0&&<details><summary>{count(others.length,"other member")}</summary>
        {others.map(m=><p key={m.user.email}>{m.user.name} · {m.role==="client_owner"?"Owner":"Contributor"} · {m.user.status}<br/>{m.user.email}</p>)}
      </details>}
    </div>
    <div><span className="status-chip" data-status={row.verificationStatus}>{labels[row.verificationStatus]}</span>
      <span className={styles.meta}>{count(row._count.releaseRows,"article")}</span></div>
    <Link prefetch={false} className={styles.action} href={publisherLink(row.id)}>View articles <Icon name="arrow" size={15}/></Link>
  </article>;
}

function ArticleRow({row}:{row:Row}) {
  const href="/admin/articles/"+row.slug;
  return <article className={styles.row}>
    <div>
      <h3>{row.own?row.title||"Untitled release":<Link prefetch={false} href={href}>{row.title||"Untitled release"}</Link>}</h3>
      <span className={styles.meta}>Updated <ReleaseDate value={row.updatedAt}/></span>
    </div>
    <Link href={publisherLink(row.organisation.id)} prefetch={false}>{row.organisation.name}</Link>
    <div><span className="status-chip" data-status={row.status}>{statusLabel[row.status]}</span>
      <SubmissionHint status={row.status}/>
      {row.status==="Published"&&<Link className={styles.subLink} href={"/press-releases/"+row.slug}>View live</Link>}
    </div>
    {row.own?<Link href="/publisher/releases">Open workspace</Link>:
      <div className={styles.actions}>
        <ArticleReviewLink status={row.status} slug={row.slug}/>
        <Link prefetch={false} className={styles.action} href={href}>Read &amp; edit <Icon name="arrow" size={15}/></Link>
      </div>}
  </article>;
}

export default async function AdminDirectory({view,filters,awaitingSubmission=false}:{view:"publishers"|"articles";filters:Filters;awaitingSubmission?:boolean}) {
  if(!(await staffRead<{administrator:boolean}>("context")).administrator)notFound();
  const directory=view==="publishers",base=awaitingSubmission?"/admin/review":"/admin/"+view;
  const options:Record<string,string>=directory?labels:statusLabel;
  const q=typeof filters.q==="string"?filters.q.trim().slice(0,160):"";
  const status=awaitingSubmission?"Draft":typeof filters.status==="string"&&Object.hasOwn(options,filters.status)?filters.status:"";
  const publisher=!directory&&typeof filters.publisher==="string"?filters.publisher:"";
  if(publisher&&!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(publisher))notFound();
  const query=new URLSearchParams();
  if(q)query.set("q",q);
  if(status)query.set("status",status);
  if(publisher)query.set("publisher",publisher);
  const page=Number(filters.page);
  if(Number.isInteger(page)&&page>1&&page<=10000)query.set("page",String(page));
  const data=await staffRead<Results>(view+(query.size?"?"+query:""));
  const pageUrl=(n:number)=>{const p=new URLSearchParams(query);p.set("page",String(n));return base+"?"+p;};
  return <div className={styles.directory}>
    {directory&&<div id="new-publisher"><AddPublisher/></div>}
    <section id={awaitingSubmission?"review-queue":undefined} className={styles.panel}>
      <div className={styles.heading}>
        <div><h2>{awaitingSubmission?"Drafts awaiting submission":directory?"Publisher directory":data.organisation?.name||"All articles"}</h2>
          <span className={styles.meta}>{count(data.total,directory?"publisher":"article")}{q||status?" matching your filters":""}</span>
        </div>
        {awaitingSubmission?<Link href="/admin/review">Review submissions</Link>:
          <Link href={directory?"/admin/organisations":"/admin/publishers"}>{directory?"Manage verification":"Publisher directory"}</Link>}
      </div>
      {awaitingSubmission&&<p className={styles.notice}>These drafts are still with their publishers. Once the owner submits a version, it moves to the review queue.</p>}
      <form className={styles.filters} action={base} key={query.toString()}>
        {publisher&&<input type="hidden" name="publisher" value={publisher}/>}
        <label>{directory?"Search publishers":"Search articles"}
          <input type="search" name="q" defaultValue={q} maxLength={160} placeholder={directory?"Organisation, member or email":"Headline or publisher"}/>
        </label>
        {awaitingSubmission?<input type="hidden" name="status" value="Draft"/>:<label>{directory?"Verification":"Article status"}
          <select name="status" defaultValue={status}><option value="">All statuses</option>
            {(directory?Object.keys(labels):statuses).map(key=><option key={key} value={key}>{options[key]}</option>)}
          </select>
        </label>}
        <button type="submit">Search</button>
        <Link href={awaitingSubmission?base+"?status=Draft":publisher?publisherLink(publisher):base}>Reset</Link>
      </form>
      {!directory&&publisher&&<Link href="/admin/articles">Show all publishers</Link>}
      <div className={styles.results}>
        {data.items.map(row=>"memberships" in row?<PublisherRow key={row.id} row={row}/>:<ArticleRow key={row.id} row={row}/>)}
        {!data.items.length&&<p>{q||status?"No results match your filters.":directory?"No publishers yet. Add a publisher to get started.":"No articles yet."}</p>}
      </div>
      {(data.pages>1||data.page>1)&&<nav aria-label="Results pages" className={styles.pager}>
        {data.page>1&&<Link href={pageUrl(data.page-1)}>Previous page</Link>}
        <span>Page {data.page} of {data.pages}</span>
        {data.page<data.pages&&<Link href={pageUrl(data.page+1)}>Next page</Link>}
      </nav>}
    </section>
  </div>;
}
