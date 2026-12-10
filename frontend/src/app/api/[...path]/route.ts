import {apiOrigin} from "@/lib/public-api";
async function proxy(request:Request,{params}:{params:Promise<{path:string[]}>}){
  const segments=(await params).path;
  if(segments.some(s=>!/^[-a-zA-Z0-9_]+$/.test(s)))return new Response(null,{status:404});
  const path=segments.join("/");
  if(!/^(health(?:\/ready)?|me|auth\/(register|login|verify-email|verification\/resend|password-reset\/(request|confirm)|logout|sessions(?:\/[a-f0-9-]+)?)|reader(?:\/.*)?|client(?:\/.*)?|organisations\/[a-f0-9-]+\/invitations\/accept)$/.test(path))return new Response(null,{status:404});
  const write=!["GET","HEAD"].includes(request.method);
  const expectedOrigin=new URL(request.url).protocol+"//"+request.headers.get("host");
  if(write&&request.headers.get("origin")!==expectedOrigin)return new Response(null,{status:403});
  const headers=new Headers();
  for(const key of ["cookie","content-type","x-csrf-token","origin"]) {const value=request.headers.get(key);if(value)headers.set(key,value);}
  try{
    const res=await fetch(apiOrigin()+"/"+path+new URL(request.url).search,{method:request.method,headers,
      body:write?await request.text():undefined,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});
    const responseHeaders=new Headers({"Cache-Control":"no-store"});
    for(const key of ["content-type","content-disposition","set-cookie"]){const value=res.headers.get(key);if(value)responseHeaders.set(key,value);}
    return new Response(res.body,{status:res.status,headers:responseHeaders});
  }catch{return Response.json({message:"Service unavailable"},{status:503});}
}
export {proxy as GET,proxy as POST,proxy as PATCH,proxy as PUT,proxy as DELETE};
