const {attacks,doc,p,table,link}=require("./rich-payloads.cjs");
let policy;
beforeAll(async()=>{policy=await import("../dist/releases/format.js");});
it.each(attacks)("rejects %s in all profiles and fails closed at render",(_,input)=>{
  for(const profile of ["light","page","story"]){
    expect(()=>policy.cleanRich(input,profile,30000)).toThrow();
    expect(policy.renderRich(input,[],profile)).toBe("");
  }
});
it("projects Unicode text, trims boundary paragraphs and counts across marks without link destinations",()=>{
  const source=doc({type:"paragraph"},p("Aotearoa’s co-op & Ma\u0304ori",[link("https://example.org/?a=1&b=2")]),table(2,2),p("  "));
  const value=policy.cleanRich(source,"page",30000);
  expect(value.doc.content).toHaveLength(2);
  expect(policy.extract(value)).toBe("Aotearoa’s co-op & Māori\nCell\tCell\nCell\tCell");
  expect(policy.countText(policy.extract(value))).toBe(7);
  const html=policy.renderRich(value,[],"page");
  expect(html).toContain('rel="noopener noreferrer nofollow ugc"');
  expect(html).toContain('a=1&amp;b=2');
  expect(html).toContain('<th scope="col">');
  expect(()=>policy.cleanRich(source,"light",1000)).toThrow();
  expect(()=>policy.cleanRich(doc(p("1234")),"light",3)).toThrow();
  expect(()=>policy.cleanRich(doc(p("界".repeat(27000))),"story",30000)).toThrow();
  for(const url of ["tel:+6495555555","mailto:press@example.org"])expect(policy.richHref(url)).toBe(true);
});
it("preserves supported legacy formatting and applies only a unique quoted edit to a copy",()=>{
  const rich=policy.convert("## Headline\n\n- **one**\n- two\n\n> *quote* [link](https://example.org)",true);
  const html=policy.renderRich(rich);
  for(const tag of ["h2","ul","li","strong","em","blockquote","a"])expect(html).toContain("<"+tag);
  const changed=policy.applySuggestion(rich,{quote:"one",replacement:"$1 revised"});
  expect(policy.renderRich(changed)).toContain("<strong>$1 revised</strong>");
  expect(policy.renderRich(rich)).toBe(html);
  expect(policy.applySuggestion(rich,{quote:"e",replacement:"other"})).toBeNull();
  expect(policy.applySuggestion(rich,{quote:"absent",replacement:"other"})).toBeNull();
});
it("escapes image metadata and refuses unsupported media and profile capabilities",()=>{
  const publicId="a".repeat(32),rich=doc(p("Body"),{type:"image",attrs:{ref:publicId}});
  const image={publicId,altText:'" onerror="run()',caption:"<svg>",credit:"A & B",
    variants:{hero:{url:"/api/public/media/"+publicId+"/hero",width:640,height:360}}};
  expect(policy.renderRich(rich,[image])).toContain('alt="&quot; onerror=&quot;run()"><figcaption>&lt;svg&gt; · A &amp; B');
  expect(policy.renderRich(rich,[])).toBe("<p>Body</p>");
  expect(policy.imageRefs(policy.withoutImages(rich))).toEqual([]);
  for(const profile of ["light","page"])expect(()=>policy.cleanRich(rich,profile,30000)).toThrow();
  expect(()=>policy.cleanRich(doc(p("code",[{type:"code"}])),"light",1500)).toThrow();
});
