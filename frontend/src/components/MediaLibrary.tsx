"use client";
import ReleaseImage from "./ReleaseImage";
import Link from "next/link";
import {useRef,useState,type ReactNode,type FormEvent} from "react";
import {CmsContext,type CmsImage,type Library,type Picker} from "@/lib/cms-media";
import {pages} from "@/lib/content";
import {request,ApiError} from "@/lib/reader-client";
import {ConfirmDialog,Modal,Toast} from "./AdminUI";
import Icon from "./Icon";
import "./media-library.css";
import FieldLabel from "@/components/FieldLabel";

const missingPreview = <div className="release-image-alt">Image unavailable</div>;

const size=(bytes:number)=>bytes<1048576?Math.ceil(bytes/1024)+" KiB":(bytes/1048576).toFixed(1)+" MiB";
const label=(key:string)=>pages[key as keyof typeof pages]??key;
const pageSize=12;

export default function MediaLibrary({initial,children}:{initial:Library;children?:ReactNode}){
  const [library,setLibrary]=useState(initial);
  const [picker,open]=useState<Picker>();
  const revisions=Object.fromEntries(library.items.map(i=>[i.publicId,i.revision]));
  if(!children)return <Collection library={library} update={setLibrary}/>;
  return <CmsContext.Provider value={{images:library.items,revisions,open}}>
    {children}
    {picker&&<Modal title="Choose a page image" onClose={()=>open(undefined)}>
      <Collection library={library} update={setLibrary} picker={{...picker,insert:id=>{open(undefined);picker.insert(id);}}}/>
    </Modal>}
  </CmsContext.Provider>;
}

function Collection({library,update,picker}:{library:Library;update:(data:Library)=>void;picker?:Picker}){
  const searchBox=useRef<HTMLInputElement>(null);
  const [query,search]=useState(""),[filter,setFilter]=useState("all"),[page,setPage]=useState(0);
  const [editing,edit]=useState<CmsImage|"new">(),[removing,remove]=useState<CmsImage>();
  const [busy,wait]=useState(false),[message,notify]=useState(""),[error,report]=useState("");
  const {items,usage,limits}=library;
  const filtered=items.filter(i=>(filter==="all"||(filter==="live"?i.live.length:filter==="unused"?!i.used:!i.live.length))&&
    [i.altText,i.caption,i.credit].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const start=page*pageSize;
  const full=usage.assets>=limits.assets||usage.storageBytes>=limits.storageBytes;
  const item=editing&&editing!=="new"?editing:null;
  function reset(){search("");setFilter("all");setPage(0);}
  async function change(path:string,method:string,body:unknown,success:string){
    if(busy)return;
    wait(true);report("");notify("");
    try{
      update(await request<Library>(path,method,body));
      reset();edit(undefined);notify(success);
    }catch(e){
      report(e instanceof ApiError&&e.code==="library_full"?"The library is full. Remove unused images first.":
        e instanceof ApiError&&e.status===413?"This file is too large. Select a smaller image.":
        e instanceof Error?e.message:"Unable to save. Try again.");
    }finally{wait(false);}
  }
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const data=new FormData(e.currentTarget);
    if(!String(data.get("altText")).trim()){report("Enter alternative text describing the image.");return;}
    if(item)void change("admin/media/"+item.publicId,"PATCH",{...Object.fromEntries(data),revision:item.revision},"Image details saved.");
    else{
      const file=data.get("file");
      if(!(file instanceof File)||!file.size||file.size>limits.fileBytes){report("Choose an image up to "+size(limits.fileBytes)+".");return;}
      void change("admin/media","POST",data,"Image uploaded.");
    }
  }
  return <div className="cms-library">
    <div className="cms-tools">
      <div>
        <h3>Page images</h3>
        <p>{usage.assets} of {limits.assets} images · {size(usage.storageBytes)} of {size(limits.storageBytes)}</p>
        <progress aria-label="Library storage used" value={usage.storageBytes} max={limits.storageBytes}/>
      </div>
      <button type="button" className="cms-primary" disabled={busy||full} onClick={()=>{report("");notify("");edit("new");}}>Upload image</button>
    </div>
    {full&&<p role="alert">Library full. Remove unused images to free space.</p>}
    <div className="cms-filter">
      <label>Search images<input ref={searchBox} type="search" placeholder="Alt text, caption or credit" value={query}
        onChange={e=>{search(e.target.value);setPage(0);}}/></label>
      <label>Visibility<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}}>
        <option value="all">All images</option><option value="live">Published</option>
        <option value="private">Private</option><option value="unused">Unused</option>
      </select></label>
    </div>
    <p>{picker?"Insert up to "+limits.images+" images across the page and its FAQ answers.":"Images stay private until a page using them is published. Saved revisions protect images from deletion."}</p>
    {!editing&&(message||error)&&<Toast error={!!error}>{error||message}</Toast>}
    {filtered.length?<ul className="cms-cards">
      {filtered.slice(start,start+pageSize).map(i=>{
        const preview=i.variants.thumb,hero=i.variants.hero,used=picker?.used.includes(i.publicId);
        return <li key={i.publicId}>
          <div className="cms-art"><ReleaseImage unoptimized src={preview.url} width={preview.width} height={preview.height} alt={i.altText} fallback={missingPreview}/></div>
          <div className="cms-card-body">
            <span className="cms-badge" data-live={!!i.live.length}>{i.live.length?"Published":i.used?"Private":"Unused"}</span>
            <strong>{i.altText}</strong>
            <p>{hero.width} × {hero.height} · {size(i.sizeBytes)} · WebP</p>
            {i.caption&&<p>{i.caption}</p>}{i.credit&&<p>Credit · {i.credit}</p>}
            {!picker&&<>
              {i.live.map(key=><Link key={key} href={"/"+(key==="guidelines"?"editorial-guidelines":key)}>View {label(key)}</Link>)}
              {i.drafts.map(key=><Link key={key} href={"/admin/pages?page="+key}>Draft · {label(key)}</Link>)}
              {i.used&&!i.drafts.length&&!i.live.length&&<p>Retained for revision history</p>}
            </>}
            <div className="cms-actions">
              {picker?<button type="button" className="cms-primary" disabled={used} onClick={()=>picker.insert(i.publicId)}>
                {used?"Already inserted":"Insert image"}</button>:<>
                <button type="button" disabled={busy} onClick={()=>{report("");notify("");edit(i);}}>Edit details</button>
                {!i.used&&<button type="button" disabled={busy} className="admin-danger" onClick={()=>remove(i)}>Delete</button>}
              </>}
            </div>
          </div>
        </li>;
      })}
    </ul>:<div className="cms-empty"><Icon name="image" size={32}/><h3>{items.length?"No matching images":"Your library is empty"}</h3>
      {items.length?<button type="button" onClick={()=>{reset();searchBox.current?.focus();}}>Clear filters</button>:<p>Upload a rights-cleared image to use on your pages.</p>}</div>}
    {filtered.length>pageSize&&<nav className="cms-actions" aria-label="Library pages">
      <button type="button" disabled={!page} onClick={()=>setPage(page-1)}>Previous</button>
      <span>{page+1} of {Math.ceil(filtered.length/pageSize)}</span>
      <button type="button" disabled={start+pageSize>=filtered.length} onClick={()=>setPage(page+1)}>Next</button>
    </nav>}
    {editing&&<Modal title={item?"Edit image details":"Upload image"} onClose={()=>{if(!busy){edit(undefined);report("");}}}>
      <form className="contact-fields cms-form" onSubmit={save}>
        {item?<><ReleaseImage unoptimized src={item.variants.thumb.url} width={item.variants.thumb.width} height={item.variants.thumb.height} alt={item.altText} fallback={missingPreview}/>
          <p>Changes apply on the next page save. Published pages keep their current details until republished.</p></>:
          <><label><FieldLabel>Image file</FieldLabel><input name="file" type="file" accept="image/png,image/jpeg,image/webp" required/></label>
          <p>Static JPEG, PNG or WebP · up to {size(limits.fileBytes)} · minimum {limits.releaseWidth} × {limits.releaseHeight} pixels.</p></>}
        <label><FieldLabel>Alternative text</FieldLabel><input name="altText" defaultValue={item?.altText} required maxLength={limits.alt} placeholder="Describe the image for readers"/></label>
        <label>Caption (optional)<input name="caption" defaultValue={item?.caption} maxLength={limits.caption}/></label>
        <label>Credit (optional)<input name="credit" defaultValue={item?.credit} maxLength={limits.credit}/></label>
        {!item&&<label className="check-field"><input type="checkbox" name="rights" value="true" required/><FieldLabel>{library.rights.wording}</FieldLabel></label>}
        {error&&<Toast error>{error}</Toast>}
        <button disabled={busy}>{busy?"Saving…":item?"Save details":"Add to library"}</button>
      </form>
    </Modal>}
    {removing&&<ConfirmDialog title="Delete unused image" phrase="DELETE" onClose={()=>remove(undefined)}
      onConfirm={()=>void change("admin/media/"+removing.publicId,"DELETE",{revision:removing.revision},"Image deleted.")}>
      <p>Remove “{removing.altText}” permanently?</p>
    </ConfirmDialog>}
  </div>;
}
