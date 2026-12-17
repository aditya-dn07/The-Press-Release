import WorkspaceNav from '@/components/WorkspaceNav';
import { redirect } from "next/navigation";
import { clientContext } from "@/lib/client-context";
import PublicPage from "@/components/PublicPage";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await clientContext();
  if (!context.member) redirect("/publisher/start");
  if (context.status === "suspended")
    return (
      <PublicPage title="Publisher account suspended">
        <p>
          Your organisation is suspended. Contact support for assistance. Publisher
          changes are unavailable.
        </p>
      </PublicPage>
    );
  const owner = context.role === "client_owner";
  const links = [
    ["/publisher", "Dashboard"],
    ["/publisher/releases", "Releases"],
    ["/publisher/contacts", "Contacts"],
    ["/publisher/notifications", "Notifications"],
    ...(owner
      ? [
          ["/publisher/organisation", "Organisation"],
          ["/publisher/organisation/verification", "Verification"],
          ["/publisher/team", "Team"],
          ["/publisher/newsroom", "Newsroom"],
        ]
      : []),
  ];
  return (
    <PublicPage title={context.name + " publisher workspace"}>
      <WorkspaceNav label="Publisher navigation" links={links}/>
      {children}
    </PublicPage>
  );
}
