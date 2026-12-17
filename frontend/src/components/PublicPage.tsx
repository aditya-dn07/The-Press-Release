import type { ReactNode } from "react";
import Header from "./Header";
import Footer from "./Footer";

export default function PublicPage({title,children,intro,trail}:{trail?:ReactNode;title:string;children:ReactNode;intro?:string}) {
  return <><Header/><main id="main-content" tabIndex={-1} className="press-width press-main">
    <div className="page-heading">{trail??<p className="editorial-eyebrow">The Press Release <span aria-hidden="true">/</span> New Zealand</p>}
      <h1>{title}</h1>{intro && <p className="press-intro">{intro}</p>}</div>
    <div className="page-body">{children}</div></main><Footer/></>;
}
