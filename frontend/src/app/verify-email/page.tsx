import PublicPage from "@/components/PublicPage";
import AuthForm, {type AuthQuery} from "@/components/AuthForm";
export const metadata={title:"Verify email",robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<AuthQuery>}){return <PublicPage title="Verify email"><AuthForm mode="verify-email" query={await searchParams}/></PublicPage>;}
