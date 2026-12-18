import PublicPage from "@/components/PublicPage";
import AuthForm, {type AuthQuery} from "@/components/AuthForm";
export const metadata={title:"Reset password",robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<AuthQuery>}){return <PublicPage title="Reset password"><AuthForm mode="reset-password" query={await searchParams}/></PublicPage>;}
