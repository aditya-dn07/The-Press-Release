import PublicPage from "@/components/PublicPage";
import AuthForm, {type AuthQuery} from "@/components/AuthForm";
export const metadata={title:"Forgot password",robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<AuthQuery>}){return <PublicPage title="Forgot password"><AuthForm mode="forgot-password" query={await searchParams}/></PublicPage>;}
