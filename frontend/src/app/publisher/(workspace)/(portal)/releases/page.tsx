import { ReleaseList } from "@/components/ClientReleases";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const input = await searchParams;
  const q = new URLSearchParams();
  for (const key of ["q", "status", "page"])
    if (typeof input[key] === "string" && input[key]) q.set(key, input[key]);
  return <ReleaseList key={q.toString()} query={q.toString()} />;
}
