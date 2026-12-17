const {doc,p}=require("./rich-payloads.cjs");
let lib,format,limits;
beforeAll(async()=>{
  lib=await import("../dist/editorial/cms-images.js");
  format=await import("../dist/releases/format.js");
  limits=(await import("../dist/media/policy.js")).mediaLimits;
});
const id="cms_"+"A".repeat(32);
const image=ref=>({type:"image",attrs:{ref}});
it("separates publisher and CMS image namespaces and never accepts a URL",()=>{
  const rich=doc(p("Local report"),image(id));
  expect(format.cleanRich(rich,"page",200)).toMatchObject({contentFormat:1});
  for(const profile of ["story","light"])expect(()=>format.cleanRich(rich,profile,200)).toThrow();
  for(const ref of ["A".repeat(32),"cms_https://example.org/a","data:image/png;base64,123"])
    expect(()=>format.cleanRich(doc(image(ref)),"page",200)).toThrow();
  expect(()=>format.cleanRich(doc({...image(id),attrs:{ref:id,src:"evil"}}),"page",200)).toThrow();
});
it("bounds the entire page including all answers and deduplicates stored placements",()=>{
  const bodyRich=doc(image(id)),answer={answerRich:bodyRich};
  expect(lib.pageRefs({bodyRich,groups:[{questions:[answer]}]})).toEqual([id]);
  expect(()=>lib.pageRefs({bodyRich,groups:[{questions:Array(limits.images).fill(answer)}]})).toThrow();
});
it("checks both capacity limits including exact byte boundary",()=>{
  expect(()=>lib.checkCapacity(limits.assets-1,limits.storageBytes-1,1)).not.toThrow();
  expect(()=>lib.checkCapacity(limits.assets,0,1)).toThrow();
  expect(()=>lib.checkCapacity(0,limits.storageBytes,1)).toThrow();
});
it("checks alt, caption, credit, unknown keys and control characters",()=>{
  expect(lib.metadata.parse({altText:" Local image "})).toEqual({altText:"Local image",caption:"",credit:""});
  for(const bad of [{altText:" "},{altText:"x".repeat(251)},{caption:"<svg onload=alert(1)>"},{credit:"x".repeat(101)},{credit:"a\0b"},{uploadedBy:"x"}])
    expect(lib.metadata.safeParse({altText:"Local",...bad}).success).toBe(false);
});
