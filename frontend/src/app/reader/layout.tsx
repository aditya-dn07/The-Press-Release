import {redirect} from "next/navigation";
import WorkspaceNav from '@/components/WorkspaceNav';
import {readReaderAccount} from '@/lib/reader-account';
import PublicPage from "@/components/PublicPage";
import {withPublicRateLimit} from '@/components/RequestNotice';
export const metadata={title:"Reader account",robots:{index:false,follow:false}};
export default withPublicRateLimit(async function Layout({children}:{children:React.ReactNode}){
  const res=await readReaderAccount('/me');
  if(res.status===401)redirect("/login?returnTo=/reader");
  if(!res.ok)throw Error("Account temporarily unavailable");
  if((await res.clone().json()).session?.restricted)redirect('/staff/mfa');
  return <PublicPage title="Reader account"><WorkspaceNav label="Reader account" links={[["/reader","Dashboard"],["/reader/saved","Saved"],["/reader/following","Following"],["/reader/preferences","Preferences"],["/reader/profile","Profile"]]}/>{children}</PublicPage>;
});
