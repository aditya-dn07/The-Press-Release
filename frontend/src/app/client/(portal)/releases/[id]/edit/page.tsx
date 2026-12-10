import { releaseData } from "@/lib/client-release-server";
import ReleaseEditor from "@/components/ReleaseEditor";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <ReleaseEditor initial={await releaseData((await params).id)} />;
}
