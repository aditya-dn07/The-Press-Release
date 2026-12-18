import { Skeleton } from "@/components/AdminUI";
export default function Loading(){
  // Native navigation stays usable while a suspended route has not hydrated.
  return <section aria-live="polite">
    <Skeleton label="Loading staff workspace…"/>
    <div className="admin-loading-help">
      <p className="admin-muted">This page is taking longer than usual. You can retry without leaving this section.</p>
      <a href="" className="submit-link">Reload this page</a>
    </div>
  </section>;
}
