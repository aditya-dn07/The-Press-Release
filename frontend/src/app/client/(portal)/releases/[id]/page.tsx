import { releaseData } from "@/lib/client-release-server";
import { ReleaseStatus } from "@/components/ClientReleases";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <ReleaseStatus initial={await releaseData((await params).id)} />;
}
