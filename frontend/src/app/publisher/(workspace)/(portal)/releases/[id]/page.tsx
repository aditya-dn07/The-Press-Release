import { releaseData } from "@/lib/client-release-server";
import { ReleaseStatus } from "@/components/ClientReleases";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const release = await releaseData((await params).id);
  return <ReleaseStatus key={release.id} initial={release} />;
}
