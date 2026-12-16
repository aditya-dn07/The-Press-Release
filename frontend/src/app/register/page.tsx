import PublicPage from "@/components/PublicPage";
import AuthForm from "@/components/AuthForm";
export const metadata={title:"Register",robots:{index:false,follow:false}};
export default function Page(){return <PublicPage title="Register" intro="Create your account to save stories, follow your interests and start publishing."><div className="public-auth-layout"><aside className="public-auth-intro"><p className="auth-eyebrow">JOIN THE PRESS RELEASE</p><h2>Stay connected to<br/>New Zealand stories.</h2><p>Use an email address you can access. We will send a verification link before your first sign-in.</p></aside><section className="public-auth-card" aria-label="Create an account"><h2>Create your account</h2><AuthForm mode="register"/></section></div></PublicPage>;}
