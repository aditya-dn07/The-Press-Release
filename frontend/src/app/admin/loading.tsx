import { Skeleton } from "@/components/AdminUI";
export default function Loading(){
  // Native navigation stays usable while a suspended route has not hydrated.
  // eslint-disable-next-line @next/next/no-html-link-for-pages -- Recovery must work before Link can hydrate.
  return <section aria-live="polite"><Skeleton label="Loading staff workspace…"/><p className="admin-muted">If loading continues, return to the dashboard and try again.</p><a href="/admin" className="submit-link">Return to dashboard</a></section>;
}
