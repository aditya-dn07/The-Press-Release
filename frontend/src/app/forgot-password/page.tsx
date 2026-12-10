import PublicPage from "@/components/PublicPage";
import AuthForm from "@/components/AuthForm";
export const metadata={title:"Forgot password",robots:{index:false,follow:false}};
export default function Page(){return <PublicPage title="Forgot password"><AuthForm mode="forgot-password"/></PublicPage>;}
