import PublicPage from "@/components/PublicPage";
import AuthForm, {type AuthQuery} from "@/components/AuthForm";
import Icon from "@/components/Icon";
import Link from "next/link";
export const metadata={title:"Reader sign in",robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<AuthQuery>}){
  return <PublicPage title="Reader sign in" intro="Return to your saved stories and the topics you follow.">
    <div className="public-auth-layout reader-access">
      <aside className="public-auth-intro">
        <Icon name="book" size={34}/>
        <h2>Your reading list</h2>
        <p>Save releases for later and follow industries and places across New Zealand. Choose which updates reach your inbox.</p>
        <Link href="/press-releases">Browse the latest releases</Link>
      </aside>
      <section className="public-auth-card" aria-label="Reader account">
        <h2>Welcome back</h2>
        <AuthForm mode="login" query={await searchParams}/>
      </section>
    </div>
  </PublicPage>;
}
