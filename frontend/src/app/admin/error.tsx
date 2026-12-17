"use client";
export default function AdminError({retry}:{retry:()=>void}){
  return <section role="alert" className="admin-panel-error"><div><h2>Workspace temporarily unavailable</h2><p>The request could not be completed. Please try again.</p></div><button type="button" onClick={retry}>Try again</button></section>;
}
