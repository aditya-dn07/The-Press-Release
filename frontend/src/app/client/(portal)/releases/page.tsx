import { ReleaseList } from "@/components/ClientReleases";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const input = await searchParams;
  const q = new URLSearchParams();
  for (const key of ["q", "status", "page"])
    if (typeof input[key] === "string") q.set(key, input[key]);
  return <ReleaseList query={q.toString()} />;
}
