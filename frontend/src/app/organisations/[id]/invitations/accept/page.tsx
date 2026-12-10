import PublicPage from "@/components/PublicPage";
import InvitationAccept from "@/components/InvitationAccept";
export const metadata = {
  title: "Contributor invitation",
  robots: { index: false, follow: false },
};
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <PublicPage title="Contributor invitation">
      <InvitationAccept organisation={(await params).id} />
    </PublicPage>
  );
}
