import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import Link from "next/link";
import {apiOrigin} from "@/lib/public-api";
import PublicPage from "@/components/PublicPage";
export const metadata={title:"Reader account",robots:{index:false,follow:false}};
export default async function Layout({children}:{children:React.ReactNode}){
  const res=await fetch(apiOrigin()+"/me",{headers:{cookie:(await cookies()).toString()},cache:"no-store"});
  if(res.status===401)redirect("/login?returnTo=/reader");
  if(!res.ok)throw Error("Account temporarily unavailable");
  return <PublicPage title="Reader account"><nav aria-label="Reader account">
    {[["/reader","Dashboard"],["/reader/saved","Saved"],["/reader/following","Following"],["/reader/preferences","Preferences"],["/reader/profile","Profile"]].map(([href,label])=><Link style={{marginRight:16}} key={href} href={href}>{label}</Link>)}
  </nav>{children}</PublicPage>;
}
