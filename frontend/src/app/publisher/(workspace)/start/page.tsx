import { redirect } from "next/navigation";
import { clientContext } from "@/lib/client-context";
import PublicPage from "@/components/PublicPage";
import ClientPanel from "@/components/ClientPanel";
export default async function Start() {
  const context = await clientContext();
  if (context.member) redirect("/publisher");
  return (
    <PublicPage title="Become a Publisher">
      <ClientPanel mode="start" />
    </PublicPage>
  );
}
