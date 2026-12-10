import PublicPage from "@/components/PublicPage";
import AuthForm from "@/components/AuthForm";
export const metadata={title:"Verify email",robots:{index:false,follow:false}};
export default function Page(){return <PublicPage title="Verify email"><AuthForm mode="verify-email"/></PublicPage>;}
