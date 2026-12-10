import PublicPage from "@/components/PublicPage";
import AuthForm from "@/components/AuthForm";
export const metadata={title:"Register",robots:{index:false,follow:false}};
export default function Page(){return <PublicPage title="Register"><AuthForm mode="register"/></PublicPage>;}
