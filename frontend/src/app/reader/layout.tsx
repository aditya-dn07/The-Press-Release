import {serverApiHeaders} from '@/lib/server-api-headers';
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import WorkspaceNav from '@/components/WorkspaceNav';
import {apiOrigin} from "@/lib/public-api";
import PublicPage from "@/components/PublicPage";
export const metadata={title:"Reader account",robots:{index:false,follow:false}};
export default async function Layout({children}:{children:React.ReactNode}){
  const res=await fetch(apiOrigin()+"/me",{headers:await serverApiHeaders('GET','/me',{cookie:(await cookies()).toString()}),cache:"no-store"});
  if(res.status===401)redirect("/login?returnTo=/reader");
  if(!res.ok)throw Error("Account temporarily unavailable");
  return <PublicPage title="Reader account"><WorkspaceNav label="Reader account" links={[["/reader","Dashboard"],["/reader/saved","Saved"],["/reader/following","Following"],["/reader/preferences","Preferences"],["/reader/profile","Profile"]]}/>{children}</PublicPage>;
}
