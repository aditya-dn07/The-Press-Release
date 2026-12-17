import { Schema, type MarkSpec, type NodeSpec } from "prosemirror-model";
import { tableNodes } from "prosemirror-tables";
import { richHref, rel, type Figure, type Profile } from "../../../backend/src/releases/format";

export function schemaFor(profile:Profile,images:()=>Figure[]){
  const light=profile==="light";
  const nodes:Record<string,NodeSpec>={
    doc:{content:light?"block+":profile==="page"?"(block|table)+":"(block|table|image)+"},
    paragraph:{content:"inline*",group:"block",parseDOM:[{tag:"p"}],toDOM:()=>["p",0]},
    text:{group:"inline"},
    hard_break:{inline:true,group:"inline",selectable:false,parseDOM:[{tag:"br"}],toDOM:()=>["br"]},
    bullet_list:{content:"list_item+",group:"block",parseDOM:[{tag:"ul"}],toDOM:()=>["ul",0]},
    ordered_list:{content:"list_item+",group:"block",parseDOM:[{tag:"ol"}],toDOM:()=>["ol",0]},
    list_item:{content:"paragraph (paragraph|bullet_list|ordered_list)*",defining:true,parseDOM:[{tag:"li"}],toDOM:()=>["li",0]},
  };
  const marks:Record<string,MarkSpec>={
    strong:{parseDOM:[{tag:"strong"},{tag:"b"}],toDOM:()=>["strong",0]},
    em:{parseDOM:[{tag:"em"},{tag:"i"}],toDOM:()=>["em",0]},
    link:{attrs:{href:{}},inclusive:false,parseDOM:[{tag:"a[href]",getAttrs:el=>{
      const href=el.getAttribute("href")??"";
      return richHref(href)?{href}:false;
    }}],toDOM:mark=>["a",{href:mark.attrs.href,rel},0]},
  };
  if(!light){
    nodes.heading={attrs:{level:{default:2}},group:"block",defining:true,content:"inline*",
      parseDOM:[2,3,4].map(level=>({tag:"h"+level,attrs:{level}})),toDOM:n=>["h"+n.attrs.level,0]};
    nodes.blockquote={content:"block+",group:"block",defining:true,parseDOM:[{tag:"blockquote"}],toDOM:()=>["blockquote",0]};
    nodes.horizontal_rule={group:"block",parseDOM:[{tag:"hr"}],toDOM:()=>["hr"]};
    Object.assign(nodes,tableNodes({cellContent:"paragraph+",cellAttributes:{}}));
    // Constrain horizontal scrolling to the table, including while editing.
    nodes.table.toDOM=()=>["div",{class:"rich-scroll",role:"region","aria-label":"Data table",tabindex:"0"},["table",["tbody",0]]];
    nodes.table_header.toDOM=()=>["th",{scope:"col"},0];
    marks.underline={parseDOM:[{tag:"u"}],toDOM:()=>["u",0]};
    marks.strike={parseDOM:[{tag:"s"},{tag:"del"},{tag:"strike"}],toDOM:()=>["s",0]};
    marks.code={code:true,parseDOM:[{tag:"code"}],toDOM:()=>["code",0]};
  }
  if(profile==="story"){
    nodes.image={attrs:{ref:{}},draggable:false,atom:true,toDOM:n=>{
      const image=images().find(i=>i.publicId===n.attrs.ref);
      const src=image?.variants.hero?.url;
      if(!image||!src)return ["div",{class:"rich-image-pending"},"Attached image"];
      return ["figure",["img",{src,alt:image.altText}],["figcaption",[image.caption,image.credit].filter(Boolean).join(" · ")]];
    }};
  }
  return new Schema({nodes,marks});
}

// Parse untrusted clipboard markup in inert template contents. Only rebuilt nodes
// enter ProseMirror's parser. Never attach the source subtree to the live document.
export function clipboardHTML(value:string){
  if(value.length>250000)throw Error("Paste smaller sections.");
  const source=document.createElement("template"),target=document.createElement("div");
  source.innerHTML=value;
  let count=0;
  function copy(node:Node,parent:HTMLElement,depth:number){
    if(depth>36||++count>6000)throw Error("Paste smaller sections.");
    if(node.nodeType===Node.TEXT_NODE){parent.append(node.textContent??"");return;}
    if(node.nodeType!==Node.ELEMENT_NODE)return;
    const el=node as HTMLElement,tag=el.localName;
    if(el.namespaceURI!=="http://www.w3.org/1999/xhtml"||/^(script|style|link|meta|object|embed|iframe|form|input|button|video|audio|img|picture|template|noscript|textarea|title|base)$/.test(tag))return;
    function wrap(name:string){
      const clean=document.createElement(name);
      parent.append(clean);
      parent=clean;
    }
    if(tag==="a"){
      const href=el.getAttribute("href")??"";
      if(richHref(href)){wrap("a");parent.setAttribute("href",href);}
    }else if(tag==="h1")wrap("h2");
    else if(/^(p|br|strong|em|b|i|s|u|del|strike|code|h[234]|ul|ol|li|blockquote|hr|table|tbody|thead|tr|td|th|div)$/.test(tag))wrap(tag);
    // Word and Docs often store emphasis as style on a span. Only the
    // corresponding semantic marks survive, never the CSS values.
    if(tag==="span"){
      if(/^(bold|[6-9]00)$/.test(el.style.fontWeight))wrap("strong");
      if(el.style.fontStyle==="italic")wrap("em");
      if(el.style.textDecoration.includes("underline"))wrap("u");
      if(el.style.textDecoration.includes("line-through"))wrap("s");
    }
    for(const child of el.childNodes)copy(child,parent,depth+1);
  }
  for(const node of source.content.childNodes)copy(node,target,0);
  return target;
}
