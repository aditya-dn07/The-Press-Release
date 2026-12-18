import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiOrigin } from "./public-api";
import { serverApiHeaders, serverApiSignal } from './server-api-headers';
export type ClientContext = {
  member: boolean;
  role?: string;
  name?: string;
  slug?: string;
  status?: string;
};
export async function clientContext(owner = false) {
  const res = await fetch(apiOrigin() + "/client/context", {
    headers: await serverApiHeaders('GET', '/client/context', { cookie: (await cookies()).toString() }),
    cache: "no-store",
    signal: serverApiSignal(),
  });
  if (res.status === 401) redirect("/publisher/login?returnTo=/publisher");
  if (!res.ok) throw Error("Client context unavailable");
  const result: ClientContext = await res.json();
  if (owner && result.role !== "client_owner") redirect("/publisher");
  return result;
}
