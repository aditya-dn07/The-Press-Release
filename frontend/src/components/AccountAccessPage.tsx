import type { ReactNode } from "react";
import AuthForm, { type AuthQuery } from "./AuthForm";
import Footer from "./Footer";
import Header from "./Header";

export default function AccountAccessPage({
  mode, title, description, feature, query,
}: {
  mode: "login" | "publisher-login" | "register" | "publisher-register" | "forgot-password" | "reset-password";
  title: string;
  description: string;
  feature?: {title: string; copy: ReactNode; artwork: ReactNode};
  query: AuthQuery;
}) {
  return <>
    <Header/>
    <main id="main-content" tabIndex={-1} className="press-width press-main">
      <div className={feature ? "account-access" : "account-access account-access-compact"}>
        <section className="account-access-entry" aria-labelledby="account-access-title">
          <h1 id="account-access-title">{title}</h1>
          <p className="account-access-description">{description}</p>
          <AuthForm mode={mode} query={query}/>
        </section>
        {feature && <aside className="account-access-feature" aria-labelledby="account-access-feature-title">
          <div className="account-access-feature-copy">
            <h2 id="account-access-feature-title">{feature.title}</h2>
            {feature.copy}
          </div>
          <div className="account-access-artwork">{feature.artwork}</div>
        </aside>}
      </div>
    </main>
    <Footer/>
  </>;
}
