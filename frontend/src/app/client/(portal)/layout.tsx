import Link from "next/link";
import { redirect } from "next/navigation";
import { clientContext } from "@/lib/client-context";
import PublicPage from "@/components/PublicPage";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await clientContext();
  if (!context.member) redirect("/client/start");
  if (context.status === "suspended")
    return (
      <PublicPage title="Client account suspended">
        <p>
          Your organisation is suspended. Contact support for assistance. Client
          changes are unavailable.
        </p>
      </PublicPage>
    );
  const owner = context.role === "client_owner";
  const links = [
    ["/client", "Dashboard"],
    ["/client/releases", "Releases"],
    ["/client/contacts", "Contacts"],
    ["/client/notifications", "Notifications"],
    ...(owner
      ? [
          ["/client/organisation", "Organisation"],
          ["/client/organisation/verification", "Verification"],
          ["/client/team", "Team"],
          ["/client/newsroom", "Newsroom"],
        ]
      : []),
  ];
  return (
    <PublicPage title={context.name + " client portal"}>
      <nav aria-label="Client navigation">
        {links.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            prefetch={false}
            style={{ marginRight: 16 }}
          >
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </PublicPage>
  );
}
