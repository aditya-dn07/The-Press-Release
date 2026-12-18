"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, request } from "@/lib/reader-client";
import { editable, limits, statusLabel, wordCount, type Status } from "@/lib/releases";
import RichTextEditor from "./RichTextEditor";
import RichCopy from "./RichCopy";
import ArticleContent from "./ArticleContent";
import type {PublicImage} from "@/lib/media-types";
import {countText,type Rich} from "../../../backend/src/releases/format";
import { contentError } from "../../../backend/src/releases/format";
import { ReleaseDate } from "./ReleaseNavigation";
import { ArticleReviewLink, SubmissionHint } from "./ArticleReviewLink";
import styles from "./Directory.module.css";
import FieldLabel from "@/components/FieldLabel";

const fields = {
  title:["Headline",limits.headline,0],
  summary:["Summary",limits.summary,3],
  body:["Article body",limits.bodyCharacters,15],
  byline:["Byline",limits.byline,0],
  location:["Location",limits.location,0],
  boilerplate:["About the organisation",limits.boilerplate,4],
  seoTitle:["SEO title",limits.seoTitle,0],
  seoDescription:["SEO description",limits.seoDescription,3],
} as const;
type Key = keyof typeof fields;
type Copy = Record<Key,string>;
export type Article = Record<Key,string|null> & {
  bodyRich?:Rich;boilerplateRich?:Rich;images:PublicImage[];videoUrl:string|null;
  id:string;slug:string;revision:number;updatedAt:string;status:Status;
  organisation:{id:string;name:string;status:string};
  versions:{number:number;submittedAt:string;title:string}[];
};
const keys=Object.keys(fields) as Key[];

export default function AdminArticle({article:a}:{article:Article}) {
  const router=useRouter();
  const initial=Object.fromEntries(keys.map(k=>[k,a[k]??""])) as Copy;
  const [text,setText]=useState(initial),[stage,setStage]=useState<"read"|"edit"|"preview">("read");
  const [rich,setRich]=useState({bodyRich:a.bodyRich,boilerplateRich:a.boilerplateRich});
  const [note,setNote]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const live=a.status==="Published",reopen=a.status==="Scheduled"||a.status==="Approved";
  const locked=a.organisation.status==="suspended"||(live&&a.organisation.status!=="verified");
  const dirty=keys.some(k=>text[k]!==initial[k])||rich.bodyRich!==a.bodyRich||rich.boilerplateRich!==a.boilerplateRich,words=rich.bodyRich?countText(text.body):wordCount(text.body);
  const review="/admin/releases/"+a.slug;
  const publisher="/admin/articles?publisher="+a.organisation.id;
  async function save(){
    if(busy||stage!=="preview")return;
    setBusy(true);setMessage("");
    try{
      await request("admin/articles/"+a.id,"PATCH",{...text,...rich,bodyRich:rich.bodyRich??undefined,boilerplateRich:rich.boilerplateRich??undefined,body:rich.bodyRich?"":text.body,boilerplate:rich.boilerplateRich?"":text.boilerplate,revision:a.revision,publish:live,reason:note.trim()});
      setMessage(live?"Changes published.":"Article saved.");
      setStage("read");router.refresh();
    }catch(err){
      setMessage(err instanceof ApiError&&err.code==="missing_version"?"The original saved version could not be found. This article was not changed.":err instanceof ApiError?err.message:"Could not confirm the save. Check the article before retrying.");
      setBusy(false);
    }
  }
  return <div className={styles.directory}>
    <nav className={styles.pager} aria-label="Article links">
      <Link href="/admin/articles">All articles</Link>
      <Link href={publisher}>{a.organisation.name}</Link>
      {a.versions.length>0&&<Link href={review}>Review &amp; history</Link>}
      {live&&<Link href={"/press-releases/"+a.slug}>View live</Link>}
    </nav>
    <section className={styles.panel}>
      <div className={styles.heading}>
        <div>
          <span className="status-chip" data-status={a.status}>{statusLabel[a.status]}</span>
          <span className={styles.meta}>Revision {a.revision} · Updated <ReleaseDate value={a.updatedAt} includeTime/></span>
        </div>
        {stage==="read"&&<div className={styles.pager}>
          {!locked&&<button disabled={busy} onClick={()=>{setMessage("");setStage("edit");}}>Edit article</button>}
          {!busy&&<ArticleReviewLink status={a.status} slug={a.slug}/>}
        </div>}
      </div>
      {stage==="read"&&<SubmissionHint status={a.status} detail/>}
      {locked&&<p className="notice">Editing is unavailable until the organisation is active and verified.</p>}
      {stage==="edit"?<form className={styles.create} onSubmit={e=>{
        e.preventDefault();
        const problem=!rich.bodyRich&&contentError(text.body);
        if(!text.title.trim())return setMessage("Enter a headline.");
        if(problem)return setMessage(problem);
        if(!editable(a.status)&&(words<limits.bodyMin||words>limits.bodyMax))return setMessage("Submitted articles must contain 50–800 words.");
        if(note.trim().length<10)return setMessage("Describe your changes in at least 10 characters.");
        setMessage("");setStage("preview");
      }}>
        {keys.map(key=>{
          const [label,maxLength,rows]=fields[key];
          if(key==="body"||key==="boilerplate"){
            const story=key==="body";
            return <div key={key} className={styles.wide}><RichTextEditor profile={story?"story":"light"} label={label}
              limit={maxLength} value={story?rich.bodyRich:rich.boilerplateRich} text={text[key]} images={a.images}
              onChange={(value,doc)=>{setText({...text,[key]:value});setRich({...rich,[key+"Rich"]:doc});}}/></div>;
          }
          const input={name:key,value:text[key],maxLength,required:key==="title",onChange:(event:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>setText({...text,[key]:event.target.value})};
          return <div key={key} className={rows||key==="title"?styles.wide:undefined}>
            <label><FieldLabel required={input.required}>{label}</FieldLabel>{rows?<textarea rows={rows} {...input}/>:<input {...input}/>}</label>
          </div>;
        })}
        <label className={styles.wide}><FieldLabel>Change note</FieldLabel><input value={note} onChange={e=>setNote(e.target.value)} required minLength={10} maxLength={2000} placeholder="What changed and why?"/></label>
        <div className={styles.pager}>
          <button type="submit" disabled={!dirty}>Preview changes</button>
          <button type="button" onClick={()=>{setStage("read");setNote("");setText(initial);setRich({bodyRich:a.bodyRich,boilerplateRich:a.boilerplateRich});setMessage("");}}>Cancel</button>
        </div>
      </form>:<>
        <article className={styles.copy}>
          <h2>{text.title||"Untitled release"}</h2>
          <p className={styles.meta}>{[text.byline,text.location].filter(Boolean).join(" · ")}</p>
          <ArticleContent embedded title={text.title} summary={text.summary} body={text.body} bodyRich={rich.bodyRich}
            media={{images:a.images,videoUrl:a.videoUrl}}/>
          {!text.body&&!rich.bodyRich&&<p>No article body yet.</p>}
          {text.boilerplate&&<aside className="private-boilerplate"><strong>Company boilerplate · Private</strong>
            <RichCopy profile="light" text={text.boilerplate} rich={rich.boilerplateRich}/></aside>}
          {(text.seoTitle||text.seoDescription)&&<details open={stage==="preview"}><summary>Search preview</summary><strong>{text.seoTitle||text.title}</strong><p>{text.seoDescription||text.summary}</p></details>}
        </article>
        {stage==="preview"&&<div className={styles.confirm}>
          <h3>Confirm changes</h3>
          <p>{note}</p>
          <p>{live?"This will update the live article immediately. Its URL and publication date stay the same.":reopen?"Saving cancels any scheduled publication and returns this article to review.":"These changes will be saved without publishing."}</p>
          <div className={styles.pager}>
            <button disabled={busy} onClick={save}>{busy?"Saving…":live?"Publish changes":"Save changes"}</button>
            <button disabled={busy} type="button" onClick={()=>{setStage("edit");setMessage("");}}>Continue editing</button>
          </div>
        </div>}
      </>}
      {message&&<p role="status" className={styles.feedback}>{message}</p>}
    </section>
  </div>;
}
