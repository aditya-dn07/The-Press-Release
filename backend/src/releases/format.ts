// Pure shared policy: used by server validation/renderer and browser word-count display.
export const limits = {
  bodyCharacters: 30000,
  draftWritesPerMinute: 120,
  submitAttemptsPerHour: 5,
  headline: 150,
  summary: 300,
  bodyMin: 50,
  bodyMax: 800,
  byline: 100,
  location: 100,
  industries: 3,
  topics: 5,
  tags: 10,
  tag: 30,
  seoTitle: 70,
  seoDescription: 170,
  drafts: 50,
  submissions: 5,
  boilerplate: 1500,
} as const;
export const declarationVersion = "release-declarations-v1-placeholder";
export const declarations = [
  "I am authorised to submit this release for the organisation.",
  "The content is accurate and I have the right to publish it, including any quoted people and third-party material.",
  "I understand it will be reviewed, may be edited, rejected or returned for changes, and publication is not guaranteed.",
  "I understand this service publishes on The Press Release website, newsroom and RSS only, with no external distribution.",
] as const;
export function wordCount(value: string) {
  return countText(value.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"));
}
export function escape(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
export function safeLink(value: string) {
  try {
    const u = new URL(value);
    return (
      (u.protocol === "https:" && !u.username && !u.password) ||
      u.protocol === "mailto:"
    );
  } catch {
    return false;
  }
}
export function contentError(text: string) {
  if (text.includes("<")) return "Raw HTML is not supported.";
  if (/!\[|^\s*\||`{3}|^\s*---\s*$/m.test(text))
    return "Images, tables, code and embeds are not supported.";
  const matches = text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g);
  for (const m of matches)
    if (!safeLink(m[1])) return "Links must use https or mailto.";
  return null;
}
function inline(value: string): string {
  // Tokenise before escaping: link attributes are never taken from generated markup.
  return value
    .split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g)
    .map((token) => {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (link)
        return safeLink(link[2])
          ? '<a href="' +
              escape(link[2]) +
              '" rel="nofollow noopener noreferrer">' +
              escape(link[1]) +
              "</a>"
          : escape(token);
      if (token.startsWith("**") && token.endsWith("**"))
        return "<strong>" + escape(token.slice(2, -2)) + "</strong>";
      if (token.startsWith("*") && token.endsWith("*"))
        return "<em>" + escape(token.slice(1, -1)) + "</em>";
      return escape(token);
    })
    .join("");
}
export function renderBody(body: string) {
  // Legacy plain demo paragraphs are a subset. Raw markup is escaped even for legacy rows.
  return body
    .replaceAll("\r\n", "\n")
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((block) => {
      const lines = block.split("\n");
      if (lines.every((l) => /^[-*] /.test(l)))
        return (
          "<ul>" +
          lines.map((l) => "<li>" + inline(l.slice(2)) + "</li>").join("") +
          "</ul>"
        );
      if (lines.every((l) => /^\d+\. /.test(l)))
        return (
          "<ol>" +
          lines
            .map((l) => "<li>" + inline(l.replace(/^\d+\. /, "")) + "</li>")
            .join("") +
          "</ol>"
        );
      if (lines.every((l) => /^> ?/.test(l)))
        return (
          "<blockquote>" +
          lines
            .map((l) => "<p>" + inline(l.replace(/^> ?/, "")) + "</p>")
            .join("") +
          "</blockquote>"
        );
      return lines
        .map((l) => {
          const h = /^(#{2,3}) (.+)$/.exec(l);
          return h
            ? "<h" +
                h[1].length +
                ">" +
                inline(h[2]) +
                "</h" +
                h[1].length +
                ">"
            : "<p>" + inline(l) + "</p>";
        })
        .join("");
    })
    .join("");
}
// Reject local gaps and overlaps by enumerating the only possible Auckland UTC offsets.
export function aucklandToUtc(local: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local))
    throw Error("Enter a valid Auckland date and time.");
  const base = Date.parse(local + "Z");
  if (!Number.isFinite(base)) throw Error("Invalid date.");
  const fmt = new Intl.DateTimeFormat("en-NZ", {
    timeZone: "Pacific/Auckland",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const matches = [12, 13]
    .map((offset) => new Date(base - offset * 3600000))
    .filter((d) => {
      const p = Object.fromEntries(
        fmt.formatToParts(d).map((x) => [x.type, x.value]),
      );
      return (
        p.year + "-" + p.month + "-" + p.day + "T" + p.hour + ":" + p.minute ===
        local
      );
    });
  if (matches.length !== 1)
    throw Error(
      matches.length
        ? "This Auckland time occurs twice. Choose an unambiguous time."
        : "This Auckland time does not exist.",
    );
  return matches[0].toISOString();
}

// Version 1. One allow-list for all input paths and all rendering surfaces.
export function plainTextOnly(value:string) {
  return !/<[!/?a-z][^>]*>/i.test(value);
}
export type Profile = "story" | "page" | "light";
export type Mark = { type: string; attrs?: { href: string } };
export type RichNode = {
  type: string;
  text?: string;
  attrs?: { level?: number; ref?: string };
  marks?: Mark[];
  content?: RichNode[];
};
export type Rich = { contentFormat: 1; doc: RichNode };
export type Figure = {
  publicId?: string;
  altText: string;
  caption: string;
  credit: string;
  variants: Record<string,{url:string;width:number;height:number}>;
};
export const bounds = { rows:20, columns:10, depth:12, nodes:3000, bytes:80000 } as const;
export const cmsRef = /^cms_[A-Za-z0-9_-]{32}$/;
export const rel = "noopener noreferrer nofollow ugc";

export function richHref(href:string) {
  if(href.length>1024 || /[\s\\<>"\p{Cc}]|%0[ad]/iu.test(href))return false;
  if(/^tel:\+?\d[\d().-]{2,30}$/i.test(href))return true;
  if(/^mailto:[^@?&#:]+@[^@?&#:]+\.[^@?&#:]+$/i.test(href))return true;
  return /^https:\/\/[^/]/i.test(href)&&safeLink(href);
}
function requireValid(ok: unknown): asserts ok {
  if (!ok) throw new Error("Unsupported or oversized rich text");
}
function record(v:unknown,keys:string[]) {
  requireValid(v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).every(k=>keys.includes(k)));
  return v as Record<string,unknown>;
}

export function plain(node:RichNode):string {
  if (node.type==="text")return node.text??"";
  if (node.type==="hard_break")return "\n";
  const join=node.type==="paragraph"||node.type==="heading"?"":node.type==="table_row"?"\t":"\n";
  return (node.content??[]).map(plain).join(join);
}
export function extract(r:Rich) { return plain(r.doc).trim(); }
export function countText(value:string) {
  return (value.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)??[]).length;
}
export function imageRefs(r:Rich) {
  return (r.doc.content??[]).flatMap(n=>n.type==="image"&&n.attrs?.ref?[n.attrs.ref]:[]);
}
export function withoutImages(r:Rich):Rich {
  const content=r.doc.content?.filter(n=>n.type!=="image");
  return {contentFormat:1,doc:{type:"doc",content:content?.length?content:[{type:"paragraph"}]}};
}

// No uploaded HTML or supplied DOM attributes ever become output markup.
export function cleanRich(value:unknown,profile:Profile,max:number):Rich {
  const envelope=record(value,["contentFormat","doc"]);
  requireValid(envelope.contentFormat===1);
  let nodes=0;
  const refs=new Set<string>();
  const light=profile==="light";
  const blocks=["paragraph","ordered_list","bullet_list",...(light?[]:["heading","blockquote","horizontal_rule"])];
  const allowed:Record<string,string[]>={
    doc:[...blocks,...(light?[]:["table"]),...(light?[]:["image"])],
    paragraph:["text","hard_break"],heading:["text","hard_break"],
    ordered_list:["list_item"],bullet_list:["list_item"],list_item:["paragraph","ordered_list","bullet_list"],
    blockquote:blocks,table:["table_row"],table_row:["table_cell","table_header"],
    table_cell:["paragraph"],table_header:["paragraph"],
  };
  function read(raw:unknown,parent:string,depth:number):RichNode {
    requireValid(++nodes<=bounds.nodes&&depth<=bounds.depth);
    const row=record(raw,["type","text","attrs","marks","content"]);
    const type=row.type;
    requireValid(typeof type==="string"&&(parent?allowed[parent]?.includes(type):type==="doc"));
    const result:RichNode={type};
    if(type==="text"){
      record(raw,["type","text","marks"]);
      requireValid(typeof row.text==="string"&&row.text.length>0&&!/\p{Cc}/u.test(row.text.replace(/[\t\n\r]/g,"")));
      result.text=row.text.normalize("NFC").replace(/\r\n?/g,"\n");
      if(row.marks!==undefined){
        requireValid(Array.isArray(row.marks)&&row.marks.length<=6);
        const seen=new Set<string>();
        result.marks=row.marks.map((m:unknown)=>{
          const mark=record(m,["type","attrs"]),kind=mark.type;
          requireValid(typeof kind==="string"&&!seen.has(kind));
          seen.add(kind);
          if(kind==="link"){
            const {href}=record(mark.attrs,["href"]);
            requireValid(typeof href==="string"&&richHref(href));
            return {type:kind,attrs:{href}};
          }
          requireValid(mark.attrs===undefined&&["strong","em",...(light?[]:["underline","strike","code"])].includes(kind));
          return {type:kind};
        });
      }
      return result;
    }
    requireValid(row.text===undefined&&row.marks===undefined);
    if(type==="heading"){
      const {level}=record(row.attrs,["level"]);
      requireValid(typeof level==="number"&&[2,3,4].includes(level));
      result.attrs={level};
    }else if(type==="image"){
      const {ref}=record(row.attrs,["ref"]);
      requireValid(typeof ref==="string"&&(profile==="page"?cmsRef:/^(?:[\w-]{32}|[a-f0-9]{64})$/).test(ref)&&!refs.has(ref));
      refs.add(ref);result.attrs={ref};
    }else if((type==="table_cell"||type==="table_header")&&row.attrs!==undefined){
      const a=record(row.attrs,["colspan","rowspan","colwidth"]);
      requireValid((a.colspan===undefined||a.colspan===1)&&(a.rowspan===undefined||a.rowspan===1)&&a.colwidth==null);
    }else requireValid(row.attrs===undefined);
    if(["image","horizontal_rule","hard_break"].includes(type)){
      requireValid(row.content===undefined);
      return result;
    }
    const rawChildren=row.content===undefined?[]:row.content;
    requireValid(Array.isArray(rawChildren)&&rawChildren.length<=bounds.nodes);
    const content=rawChildren.map((child:unknown)=>read(child,type,depth+1));
    if(type!=="paragraph"&&type!=="heading")requireValid(content.length>0);
    if(type==="list_item")requireValid(content[0].type==="paragraph");
    if(type==="table"){
      requireValid(content.length<=bounds.rows);
      const width=content[0].content!.length;
      requireValid(width<=bounds.columns);
      for(const [i,r] of content.entries()){
        const cell=i===0?r.content![0].type:"table_cell";
        requireValid(r.content!.length===width&&r.content!.every(c=>c.type===cell));
      }
    }
    if(type==="doc"){
      const empty=(n:RichNode)=>n.type==="paragraph"&&!plain(n).trim();
      while(content.length>1&&empty(content[0]))content.shift();
      while(content.length>1&&empty(content.at(-1)!))content.pop();
    }
    if(content.length)result.content=content;
    return result;
  }
  const rich:Rich={contentFormat:1,doc:read(envelope.doc,"",0)};
  requireValid(plainTextOnly(plain(rich.doc))&&plain(rich.doc).length<=max&&new TextEncoder().encode(JSON.stringify(rich)).length<=bounds.bytes);
  return rich;
}

const tags:Record<string,string>={paragraph:"p",blockquote:"blockquote",bullet_list:"ul",ordered_list:"ol",list_item:"li",table_row:"tr",table_cell:"td"};
export function renderRich(value:unknown,images:Figure[]=[],profile:Profile="story",base=""):string {
  let rich:Rich;
  try{rich=cleanRich(value,profile,30000);}catch{return "";}
  function html(n:RichNode):string {
    const inner=(n.content??[]).map(html).join("");
    switch(n.type){
      case "doc":return inner;
      case "text":return (n.marks??[]).reduce((s,m)=>{
        if(m.type==="link")return '<a href="'+escape(m.attrs!.href)+'" rel="'+rel+'">'+s+"</a>";
        const tag=m.type==="underline"?"u":m.type==="strike"?"s":m.type;
        return "<"+tag+">"+s+"</"+tag+">";
      },escape(n.text!));
      case "hard_break":return "<br>";
      case "horizontal_rule":return "<hr>";
      case "table":return '<div class="rich-scroll" role="region" aria-label="Data table" tabindex="0"><table><tbody>'+inner+"</tbody></table></div>";
      case "table_header":return '<th scope="col">'+inner+"</th>";
      case "image":{
        const image=images.find(i=>i.publicId===n.attrs!.ref),v=image?.variants.hero;
        if(!image||!v||!/^\/api\/(?:preview|client|public|admin)\/[\w/-]+$/.test(v.url))return "";
        const caption=[image.caption,image.credit].filter(Boolean).join(" · ");
        return '<figure><img class="release-image" loading="lazy" src="'+escape(base+v.url)+'" width="'+Number(v.width)+'" height="'+Number(v.height)+'" alt="'+escape(image.altText)+'">'+(caption?"<figcaption>"+escape(caption)+"</figcaption>":"")+"</figure>";
      }
      default:{
        const tag=n.type==="heading"?"h"+n.attrs!.level:tags[n.type];
        return "<"+tag+">"+inner+"</"+tag+">";
      }
    }
  }
  return html(rich.doc);
}

// Read-only conversion for opening a version zero draft. Legacy HTML stays text.
export function convert(text:string,markdown=false):Rich {
  function line(value:string,type="paragraph",level?:number):RichNode{
    const content:RichNode[]=[];
    for(const token of markdown?value.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g):[value]){
      if(!token)continue;
      const link=markdown&&/^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if(link&&richHref(link[2]))content.push({type:"text",text:link[1],marks:[{type:"link",attrs:{href:link[2]}}]});
      else if(markdown&&/^\*\*[^*]+\*\*$/.test(token))content.push({type:"text",text:token.slice(2,-2),marks:[{type:"strong"}]});
      else if(markdown&&/^\*[^*]+\*$/.test(token))content.push({type:"text",text:token.slice(1,-1),marks:[{type:"em"}]});
      else content.push({type:"text",text:token});
    }
    return {type,...(level?{attrs:{level}}:{}),...(content.length?{content}:{})};
  }
  const content=text.replace(/\r\n?/g,"\n").split(/\n\s*\n/).flatMap((block):RichNode[]=>{
    const lines=block.split("\n");
    if(markdown){
      const ordered=lines.every(l=>/^\d+\. /.test(l));
      if(ordered||lines.every(l=>/^[-*] /.test(l)))return [{type:ordered?"ordered_list":"bullet_list",content:lines.map(l=>({type:"list_item",content:[line(l.replace(/^(?:\d+\.|[-*]) /,""))]}))}];
      if(lines.every(l=>/^> ?/.test(l)))return [{type:"blockquote",content:lines.map(l=>line(l.replace(/^> ?/,"")))}];
    }
    return lines.map(l=>{
      const heading=markdown&&/^(#{2,3}) (.+)/.exec(l);
      return heading?line(heading[2],"heading",heading[1].length):line(l);
    });
  });
  return {contentFormat:1,doc:{type:"doc",content}};
}

export type Suggestion={quote:string;replacement:string};
export function applySuggestion(rich:Rich,s:Suggestion):Rich|null {
  if(!s.quote||extract(rich).split(s.quote).length!==2)return null;
  const next=structuredClone(rich);
  function replace(n:RichNode):boolean {
    if(n.type==="text"&&n.text?.includes(s.quote)){
      n.text=n.text.replace(s.quote,()=>s.replacement);
      return true;
    }
    return n.content?.some(replace)??false;
  }
  return replace(next.doc)?next:null;
}
