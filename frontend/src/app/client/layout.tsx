import {serverApiHeaders} from '@/lib/server-api-headers';
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiOrigin } from "@/lib/public-api";
export const metadata = {
  title: "Client portal",
  robots: { index: false, follow: false },
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const res = await fetch(apiOrigin() + "/me", {
    headers: await serverApiHeaders('GET','/me',{ cookie: (await cookies()).toString() }),
    cache: "no-store",
  });
  if (res.status === 401) redirect("/login?returnTo=/client/start");
  if (!res.ok) throw Error("Account unavailable");
  return children;
}
