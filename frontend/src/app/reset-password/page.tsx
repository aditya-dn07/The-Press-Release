import PublicPage from "@/components/PublicPage";
import AuthForm from "@/components/AuthForm";
export const metadata={title:"Reset password",robots:{index:false,follow:false}};
export default function Page(){return <PublicPage title="Reset password"><AuthForm mode="reset-password"/></PublicPage>;}
