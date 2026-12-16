import PublicPage from "@/components/PublicPage";
import AuthForm from "@/components/AuthForm";
export const metadata={title:"Log in",robots:{index:false,follow:false}};
export default function Page(){return <PublicPage title="Log in" intro="Your reading list, interests and publisher workspace, all in one place."><div className="public-auth-layout"><aside className="public-auth-intro"><p className="auth-eyebrow">YOUR ACCOUNT</p><h2>Welcome back.</h2><p>Save stories, follow the topics that matter to you and keep up with announcements across New Zealand.</p></aside><section className="public-auth-card" aria-label="Account sign in"><h2>Sign in to your account</h2><AuthForm mode="login"/></section></div></PublicPage>;}
