import {serverApiHeaders,serverApiSignal} from '@/lib/server-api-headers';
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiOrigin } from "@/lib/public-api";
export const metadata = {
  title: "Publisher dashboard",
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
    signal: serverApiSignal(),
  });
  if (res.status === 401) redirect("/publisher/login?returnTo=/publisher");
  if (!res.ok) throw Error("Account unavailable");
  return children;
}
