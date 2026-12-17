import { releaseData } from "@/lib/client-release-server";
import ReleaseEditor from "@/components/ReleaseEditor";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ step?: string }>;
}) {
  const release = await releaseData((await params).id, "/edit");
  const preview = (await searchParams).step === "submit" && release.role === "client_owner";
  return <ReleaseEditor key={release.id + ":" + preview} initial={release} preview={preview} />;
}
