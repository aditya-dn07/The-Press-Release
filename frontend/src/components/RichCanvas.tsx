"use client";
import {useEffect,useId,useRef,useState,type ReactNode} from "react";
import {DOMParser, type Node as DocNode} from "prosemirror-model";
import {EditorState,TextSelection,type Command} from "prosemirror-state";
import {EditorView} from "prosemirror-view";
import {baseKeymap,chainCommands,lift,setBlockType,toggleMark,wrapIn} from "prosemirror-commands";
import {undo,redo,history} from "prosemirror-history";
import {keymap} from "prosemirror-keymap";
import {wrapInList,splitListItem,sinkListItem,liftListItem} from "prosemirror-schema-list";
import {addRowAfter,addColumnAfter,deleteRow,deleteColumn,deleteTable,toggleHeader,tableEditing,goToNextCell,isInTable} from "prosemirror-tables";
import {bounds,imageRefs,cleanRich,convert,countText,extract,richHref,type Rich} from "../../../backend/src/releases/format";
import {clipboardHTML,schemaFor} from "@/lib/rich-schema";
import type {EditorProps} from "./RichTextEditor";
import FieldLabel from "./FieldLabel";
import "prosemirror-view/style/prosemirror.css";
import "prosemirror-tables/style/tables.css";

type Menu="link"|"image"|"table"|"plain"|"help";
function Panel({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
  const id=useId(),ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const modal=ref.current!;
    modal.showModal();
    modal.querySelector<HTMLElement>("input,textarea,button")?.focus();
    return ()=>modal.close();
  },[]);
  return <dialog ref={ref} className="rich-panel" aria-labelledby={id} onCancel={e=>{e.preventDefault();close();}}
    onKeyDown={e=>{if(e.key==="Enter"&&e.target instanceof HTMLInputElement){
      e.preventDefault();ref.current?.querySelector<HTMLButtonElement>("[data-apply]")?.click();
    }}}>
    <h3 id={id}>{title}</h3>{children}
    <button type="button" onClick={close}>Close</button>
  </dialog>;
}

function linkRange(state:EditorState){
  const {from,to,$from,empty}=state.selection,mark=state.schema.marks.link;
  const active=mark.isInSet($from.marks())??mark.isInSet($from.nodeAfter?.marks??[]);
  if(!active||!empty)return {from,to,href:active?.attrs.href as string||""};
  let a=from,b=to;
  $from.parent.forEach((node,offset)=>{
    if(!active.isInSet(node.marks))return;
    const start=$from.start()+offset,end=start+node.nodeSize;
    if(start<=b&&end>=a){a=Math.min(a,start);b=Math.max(b,end);}
  });
  return {from:a,to:b,href:active.attrs.href as string};
}
function ListIcon({ordered=false}:{ordered?:boolean}){
  return <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M7 5h12M7 10h12M7 15h12"/>
    {ordered?<path strokeWidth="1.25" d="M1 4l2-1v5M1 12a1.6 1.6 0 1 1 3 1l-3 3h4"/>:<path strokeWidth="2.5" d="M1 5h2M1 10h2M1 15h2"/>}
  </svg>;
}
// Tables are top-level blocks. Leave the cell without replacing its contents
// or an existing paragraph that follows the table.
const paragraphAfterTable:Command=(state,dispatch)=>{
  const {$from}=state.selection;
  if($from.depth<1||$from.node(1).type!==state.schema.nodes.table)return false;
  const pos=$from.after(1),next=state.doc.nodeAt(pos);
  if(dispatch){
    const tr=state.tr;
    if(next?.type!==state.schema.nodes.paragraph||next.content.size)
      tr.insert(pos,state.schema.nodes.paragraph.create());
    dispatch(tr.setSelection(TextSelection.create(tr.doc,pos+1)).scrollIntoView());
  }
  return true;
};
const leaveLastCell:Command=(state,dispatch)=>{
  const {$from,empty}=state.selection;
  if(!empty||!isInTable(state)||$from.parentOffset!==$from.parent.content.size)return false;
  // Each ancestor inside the table must also be its parent's last child.
  for(let depth=1;depth<$from.depth;depth++)
    if($from.index(depth)!==$from.node(depth).childCount-1)return false;
  return paragraphAfterTable(state,dispatch);
};
const tables={"Paragraph after table":paragraphAfterTable,"+ Row":addRowAfter,"− Row":deleteRow,"+ Column":addColumnAfter,"− Column":deleteColumn,"Header row":toggleHeader("row"),"Delete table":deleteTable};

export default function RichCanvas(props:EditorProps){
  const {label,limit,profile,text,value,images,disabled,error,required=false}=props;
  const uid=useId(),id=props.id??uid;
  const root=useRef<HTMLDivElement>(null),toolbar=useRef<HTMLDivElement>(null);
  const latest=useRef(props),view=useRef<EditorView|null>(null),feedback=useRef("");
  const [state,sync]=useState<EditorState>(),[note,announce]=useState("");
  const [menu,open]=useState<Menu>(),[href,setHref]=useState(""),[display,setDisplay]=useState("");
  const [rows,setRows]=useState("3"),[columns,setColumns]=useState("2"),[pasted,setPasted]=useState("");
  const full=profile!=="light",imageKey=profile==="story"?images?.map(i=>i.publicId).join(","):undefined;
  useEffect(()=>{latest.current=props;});
  const tools=()=>toolbar.current?.querySelector<HTMLElement>("button:not(:disabled)")?.focus();
  function editLink(s:EditorState){
    const range=linkRange(s);
    setHref(range.href);setDisplay(s.doc.textBetween(range.from,range.to));open("link");
  }
  useEffect(()=>{
    const config=latest.current;
    const schema=schemaFor(profile,()=>latest.current.images??[]);
    const {nodes,marks}=schema;
    const shortcuts:Record<string,Command>={
      "Mod-b":toggleMark(marks.strong),"Mod-i":toggleMark(marks.em),
      "Mod-z":undo,"Mod-y":redo,"Shift-Mod-z":redo,
      "Mod-k":s=>{editLink(s);return true;},
      "Alt-F10":()=>{tools();return true;},
      "Shift-Mod-8":wrapInList(nodes.bullet_list),"Shift-Mod-7":wrapInList(nodes.ordered_list),
      "Enter":chainCommands(leaveLastCell,splitListItem(nodes.list_item)),
      "Tab":chainCommands(goToNextCell(1),paragraphAfterTable,sinkListItem(nodes.list_item)),
      "Shift-Tab":chainCommands(goToNextCell(-1),liftListItem(nodes.list_item)),
      "Shift-Enter":(s,d)=>{d?.(s.tr.replaceSelectionWith(nodes.hard_break.create()));return true;},
    };
    if(full)Object.assign(shortcuts,{
      "Mod-Enter":paragraphAfterTable,
      "Mod-u":toggleMark(marks.underline),"Shift-Mod-x":toggleMark(marks.strike),"Mod-e":toggleMark(marks.code),
      "Mod-Alt-0":setBlockType(nodes.paragraph),"Mod-Alt-2":setBlockType(nodes.heading,{level:2}),
      "Mod-Alt-3":setBlockType(nodes.heading,{level:3}),"Mod-Alt-4":setBlockType(nodes.heading,{level:4}),
      "Shift-Mod-9":wrapIn(nodes.blockquote),
    });
    const initial=config.value??convert(config.text,profile==="story");
    const initialState=EditorState.create({
      doc:schema.nodeFromJSON(initial.doc),schema,
      plugins:[history(),keymap(shortcuts),keymap(baseKeymap),...(full?[tableEditing()]:[])],
    });
    const editor:EditorView=new EditorView(root.current!,{
      state:initialState,editable:()=>!latest.current.disabled,
      attributes:{id,role:"textbox","aria-label":label,"aria-multiline":"true","aria-describedby":uid+"-info",
        ...(required?{"aria-required":"true"}:{}),class:"rich-copy rich-input",spellcheck:"true"},
      handleDOMEvents:{
        drop:(_,e)=>{e.preventDefault();announce("Use the image library or paste text.");return true;},
        paste:(v,e)=>{
          e.preventDefault();
          if(!e.clipboardData||latest.current.disabled)return true;
          const html=e.clipboardData.getData("text/html");
          try{
            if(html){
              const parsed=DOMParser.fromSchema(schema).parseSlice(clipboardHTML(html));
              if(parsed.size)v.dispatch(v.state.tr.replaceSelection(parsed).scrollIntoView());
              else announce("Nothing supported to paste. Use the media library for images.");
            }else {
              const raw=e.clipboardData.getData("text/plain");
              if(raw)v.pasteText(raw);
              else announce("Choose an image from the media library.");
            }
          }catch{announce("Could not paste this selection. Try a smaller section or paste as plain text.");}
          return true;
        },
      },
      dispatchTransaction(tr){
        const next=editor.state.apply(tr);
        if(tr.docChanged){
          let rich:Rich;
          try{rich=cleanRich({contentFormat:1,doc:next.doc.toJSON()},profile,limit);}
          catch{announce("That edit exceeds a limit or uses unsupported formatting. Tables allow 20 rows and 10 columns.");return;}
          feedback.current=JSON.stringify(rich);
          latest.current.onChange?.(extract(rich),rich);
          announce("");
        }
        editor.updateState(next);
        sync(next);
      },
    });
    view.current=editor;
    feedback.current=JSON.stringify(config.value?cleanRich(initial,profile,limit):initial);
    sync(initialState);
    return ()=>{editor.destroy();view.current=null;};
  },[profile,limit,label,uid,id,full,imageKey,required]);
  useEffect(()=>{
    const v=view.current;
    if(!v)return;
    v.setProps({editable:()=>!disabled});
    const incoming=value??convert(text,profile==="story");
    // PostgreSQL JSONB may reorder object keys. A save acknowledgement must
    // preserve the selection, undo history and any empty trailing paragraph.
    const key=JSON.stringify(value?cleanRich(incoming,profile,limit):incoming);
    if(key===feedback.current)return;
    feedback.current=key;
    const doc=v.state.schema.nodeFromJSON(incoming.doc);
    if(doc.eq(v.state.doc))return;
    const next=EditorState.create({doc,plugins:v.state.plugins});
    v.updateState(next);sync(next);
  },[text,value,profile,limit,disabled]);

  function run(cmd:Command){
    const v=view.current;
    if(!v||disabled)return;
    if(!cmd(v.state,v.dispatch,v))announce("Place the cursor in a compatible paragraph first.");
    v.focus();
  }
  function close(){open(undefined);requestAnimationFrame(()=>view.current?.focus());}
  function button(name:string,icon:ReactNode,click:()=>void,pressed?:boolean,inactive=false){
    return <button type="button" key={name} aria-label={name} aria-pressed={pressed} title={name}
      disabled={disabled||inactive} onMouseDown={e=>e.preventDefault()} onClick={click}>{icon}</button>;
  }
  function mark(name:string,key:string,icon:ReactNode){
    if(!state)return null;
    const type=state.schema.marks[key],{from,to,empty,$from}=state.selection;
    const pressed=empty?!!type.isInSet(state.storedMarks??$from.marks()):state.doc.rangeHasMark(from,to,type);
    return button(name,icon,()=>run(toggleMark(type)),pressed);
  }
  function block(type:string){
    const pos=state?.selection.$from;
    if(pos)for(let d=pos.depth;d>0;d--)if(pos.node(d).type.name===type)return true;
    return false;
  }
  function list(type:string){
    if(state)run(block(type)?liftListItem(state.schema.nodes.list_item):wrapInList(state.schema.nodes[type]));
  }
  function clear(){
    run((s,dispatch)=>{
      const {from,to,empty,$from}=s.selection;
      const tr=s.tr.removeMark(empty?$from.start():from,empty?$from.end():to).setStoredMarks([]);
      if($from.parent.isTextblock)tr.setBlockType(from,to,s.schema.nodes.paragraph);
      dispatch?.(tr);return true;
    });
    if(block("list_item")&&state)run(liftListItem(state.schema.nodes.list_item));
    else if(block("blockquote"))run(lift);
  }
  function link(remove=false){
    const v=view.current!;
    const s=v.state,range=linkRange(s),type=s.schema.marks.link;
    const tr=s.tr.removeMark(range.from,range.to,type);
    if(!remove){
      const title=display.trim()||href;
      const replace=title!==s.doc.textBetween(range.from,range.to);
      if(replace)tr.insertText(title,range.from,range.to);
      tr.addMark(range.from,replace?range.from+title.length:range.to,type.create({href}));
    }
    v.dispatch(tr.scrollIntoView());close();
  }
  function insert(node:DocNode){
    const v=view.current!,tr=v.state.tr.replaceSelectionWith(node);
    tr.doc.descendants((child,pos)=>{
      if(child===node&&node.type.name==="table"){
        const end=pos+node.nodeSize;
        if(end===tr.doc.content.size)tr.insert(end,v.state.schema.nodes.paragraph.create());
        tr.setSelection(TextSelection.create(tr.doc,pos+4));
      }
    });
    v.dispatch(tr.scrollIntoView());close();
  }
  const n=state?.schema.nodes;
  function table(){
    if(!n)return;
    const grid=Array.from({length:Number(rows)},(_,i)=>n.table_row.create(null,
      Array.from({length:Number(columns)},()=> (i?n.table_cell:n.table_header).create(null,n.paragraph.create()))));
    insert(n.table.create(null,grid));
  }
  const words=countText(text);
  const headings=value?.doc.content?.filter(b=>b.type==="heading")??[];
  const tableActive=state&&full&&isInTable(state);
  const blockType=state?.selection.$from.parent;
  const outline=headings.map(h=>"H"+h.attrs?.level).join(" · ");
  return <div className={"rich-editor rich-"+profile}>
    <div className="rich-label"><span id={uid+"-label"}><FieldLabel required={required}>{label}</FieldLabel></span>
      {full&&<button type="button" onClick={()=>open("help")}>Shortcuts</button>}</div>
    {state&&n&&<div ref={toolbar} className="rich-toolbar" role="toolbar" aria-label="Formatting tools" aria-describedby={uid+"-label"} onKeyDown={e=>{
      if(e.key==="Escape"){view.current?.focus();e.preventDefault();}
      if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key)||e.target instanceof HTMLSelectElement)return;
      const items=Array.from(e.currentTarget.querySelectorAll<HTMLElement>("button:enabled,select:enabled"));
      const index=items.indexOf(e.target as HTMLElement);
      e.preventDefault();
      items[e.key==="Home"?0:e.key==="End"?items.length-1:(index+(e.key==="ArrowLeft"?-1:1)+items.length)%items.length]?.focus();
    }}>
      {button("Undo","↶",()=>run(undo),undefined,!undo(state))}
      {button("Redo","↷",()=>run(redo),undefined,!redo(state))}
      {full&&<select disabled={disabled} aria-label="Paragraph style" value={blockType?.type.name==="heading"?blockType.attrs.level:0}
        onChange={e=>{const level=Number(e.target.value);run(level?setBlockType(n.heading,{level}):setBlockType(n.paragraph));}}>
        <option value="0">Paragraph</option>{[2,3,4].map(i=><option key={i} value={i}>Heading {i}</option>)}</select>}
      {mark("Bold","strong",<strong>B</strong>)}{mark("Italic","em",<em>I</em>)}
      {full&&<>{mark("Underline","underline",<u>U</u>)}{mark("Strikethrough","strike",<s>S</s>)}{mark("Inline code","code","‹›")}</>}
      {button("Insert or edit link","Link",()=>editLink(state),!!linkRange(state).href)}
      {button("Bullet list",<ListIcon/>,()=>list("bullet_list"),block("bullet_list"))}
      {button("Numbered list",<ListIcon ordered/>,()=>list("ordered_list"),block("ordered_list"))}
      {block("list_item")&&<>{button("Indent list item","→",()=>run(sinkListItem(n.list_item)))}{button("Outdent list item","←",()=>run(liftListItem(n.list_item)))}</>}
      {full&&<>
        {button("Blockquote","❝",()=>run(block("blockquote")?lift:wrapIn(n.blockquote)),block("blockquote"))}
        {button("Horizontal rule","―",()=>insert(n.horizontal_rule.create()))}
        {button("Insert table","Table",()=>open("table"),undefined,!!tableActive)}
      </>}
      {profile==="page"&&props.pickImage&&button("Image library","Image",()=>props.pickImage?.({
        used:value?imageRefs(value):[],insert:ref=>insert(n.image.create({ref}))
      }))}
      {profile==="story"&&button("Insert uploaded image","Image",()=>open("image"))}
      {button("Clear formatting","Clear",clear)}
      {button("Paste plain text","Paste plain text",()=>{setPasted("");open("plain");})}
      {tableActive&&<div className="rich-table-tools">{Object.entries(tables).map(([name,cmd])=>button(name,name,()=>run(cmd)))}</div>}
    </div>}
    <div ref={root} className="rich-surface"/>
    <div className="rich-info" id={uid+"-info"}>
      <span>{words} words · {text.length.toLocaleString("en-NZ")} / {limit.toLocaleString("en-NZ")} characters{full&&" · "+Math.max(1,Math.ceil(words/220))+" min read"}</span>
      {profile==="story"&&<span>{words<50?"Write at least 50 words.":words>800?"Shorten to 800 words before submission.":"Within the 50–800 word range."}</span>}
      {full&&words>0&&<span>{outline?"Outline · "+outline:words>180?"Consider adding headings to guide readers.":""}
        {text.split(/[.!?]+/).some(s=>countText(s)>30)?" Consider splitting long sentences.":""}</span>}
      <span aria-live="polite" className="sr-only">{words} words, {text.length} characters</span>
    </div>
    {(note||error)&&<p role="alert">{error||note}</p>}
    {menu==="link"&&<Panel title="Link" close={close}>
      <label>Link text<input value={display} onChange={e=>setDisplay(e.target.value)}/></label>
      <label><FieldLabel>Link address</FieldLabel><input aria-required="true" placeholder="https://, mailto: or tel:" value={href} onChange={e=>setHref(e.target.value.trim())}/></label>
      {href&&!richHref(href)&&<p role="alert">Use a valid HTTPS, mailto or tel address.</p>}
      <button type="button" data-apply disabled={!richHref(href)} onClick={()=>link()}>Apply link</button>
      {state&&linkRange(state).href&&<button type="button" onClick={()=>link(true)}>Remove link</button>}
    </Panel>}
    {menu==="table"&&<Panel title="Insert table" close={close}>
      <label><FieldLabel>Rows</FieldLabel><input aria-required="true" type="number" min="1" max={bounds.rows} value={rows} onChange={e=>setRows(e.target.value)}/></label>
      <label><FieldLabel>Columns</FieldLabel><input aria-required="true" type="number" min="1" max={bounds.columns} value={columns} onChange={e=>setColumns(e.target.value)}/></label>
      <p>First row contains column headings. Use Tab and Shift+Tab to move between cells. Press Tab in the last cell or choose Paragraph after table to continue writing.</p>
      <button type="button" data-apply disabled={!/^(?:[1-9]|1\d|20)$/.test(rows)||!/^(?:[1-9]|10)$/.test(columns)} onClick={table}>Add table</button>
    </Panel>}
    {menu==="image"&&n&&<Panel title="Release images" close={close}>
      <p>Upload and save the alternative text in Media first. Captions and credits follow the image.</p>
      {images?.filter(i=>i.altText.trim()&&i.publicId).map(i=><button type="button" key={i.publicId}
        disabled={value?.doc.content?.some(b=>b.attrs?.ref===i.publicId)} onClick={()=>insert(n.image.create({ref:i.publicId}))}>{i.altText}</button>)}
    </Panel>}
    {menu==="plain"&&<Panel title="Paste plain text" close={close}>
      <label><FieldLabel>Unformatted text</FieldLabel><textarea aria-required="true" rows={6} value={pasted} onChange={e=>setPasted(e.target.value)}/></label>
      <button type="button" data-apply disabled={!pasted} onClick={()=>{view.current?.pasteText(pasted);close();}}>Insert text</button>
    </Panel>}
    {menu==="help"&&<Panel title="Keyboard shortcuts" close={close}>
      <p>Use Ctrl on Windows or Command on Mac.</p>
      <p>B bold · I italic · U underline · Shift X strike · E code · K link · Z undo · Shift Z redo</p>
      <p>Alt 2–4 headings · Alt 0 paragraph · Shift 7 numbered list · Shift 8 bullet list · Shift 9 quote</p>
      <p>Alt+F10 focuses the toolbar. Use the arrow keys or Tab to move and Escape to return. Tab and Shift+Tab navigate tables or indent lists. Ctrl/⌘+Enter starts a paragraph after the current table.</p>
    </Panel>}
  </div>;
}
