import ClientPanel from "@/components/ClientPanel";
import { clientContext } from "@/lib/client-context";
export default async function Page() {
  await clientContext(true);
  return <ClientPanel mode="organisation" />;
}
