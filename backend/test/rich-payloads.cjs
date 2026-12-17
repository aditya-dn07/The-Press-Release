const doc=(...content)=>({contentFormat:1,doc:{type:"doc",content}});
const p=(text,marks=[])=>({type:"paragraph",content:[{type:"text",text,marks}]});
const link=href=>({type:"link",attrs:{href}});
const table=(rows,columns)=>({type:"table",content:Array.from({length:rows},(_,i)=>({
  type:"table_row",content:Array.from({length:columns},()=>({type:i?"table_cell":"table_header",content:[p("Cell")]}))
}))});
const malformed=table(2,2);
malformed.content[1].content.pop();
const spanning=table(1,1);
spanning.content[0].content[0].attrs={rowspan:3};
const attacks=[
  ["raw markup","<script>alert(1)</script>"],
  ["text markup",doc(p("<img src=x onerror=alert(1)>"))],
  ["mutation markup",doc(p("<math><mtext><table><mglyph><style><!--</style><img title='--><img src=x onerror=alert(1)>'>"))],
  ...["script","svg","math","iframe","object","embed","form"].map(type=>[type,doc({type,content:[p("attack")]})]),
  ...[{onerror:"alert(1)"},{onload:"alert(2)"},{style:"width:expression(alert(3))"},{class:"unsafe"}]
    .map(attrs=>[Object.keys(attrs)[0],doc({...p("unsafe"),attrs})]),
  ...["javascript:alert(1)","java\nscript:alert(1)","data:text/html,attack","http://example.org","https://user:secret@example.org","mailto:test@example.org%0abcc:test@example.org"]
    .map((href,i)=>["link "+i,doc(p("visit",[link(href)]))]),
  ["handler",doc(p("link",[{type:"link",attrs:{href:"https://example.org",onclick:"evil()"}}]))],
  ["embedded image",doc({type:"image",attrs:{ref:"data:image/png;base64,abcdef"}})],
  ["external image",doc({type:"image",attrs:{src:"https://example.org/attack.png"}})],
  ["oversize",doc(p("a".repeat(85000)))],
  ["depth",doc(Array.from({length:16}).reduce(c=>({type:"blockquote",content:[c]}),p("nested")))],
  ["malformed",doc(malformed)],["spanning",doc(spanning)],["too tall",doc(table(21,1))],["too wide",doc(table(1,11))],
  ["heading one",doc({type:"heading",attrs:{level:1}})],
];
module.exports={attacks,doc,p,table,link};
