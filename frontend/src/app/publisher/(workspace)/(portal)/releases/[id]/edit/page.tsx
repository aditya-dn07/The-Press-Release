import { releaseData } from "@/lib/client-release-server";
import ReleaseEditor from "@/components/ReleaseEditor";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const release = await releaseData((await params).id, "/edit");
  return <ReleaseEditor key={release.id} initial={release} />;
}
