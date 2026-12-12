import type { ReactNode } from "react";
import Header from "./Header";
import Footer from "./Footer";

export default function PublicPage({title,children,intro}:{title:string;children:ReactNode;intro?:string}) {
  return <><Header/><main id="main-content" tabIndex={-1} className="press-width press-main"><h1>{title}</h1>{intro && <p className="press-intro">{intro}</p>}{children}</main><Footer/></>;
}
