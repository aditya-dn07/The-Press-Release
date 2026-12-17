import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { apiOrigin } from "./public-api";
import { serverApiHeaders } from './server-api-headers';
import type { Draft } from "./releases";
export async function releaseData(id: string) {
  const res = await fetch(
    apiOrigin() + "/client/releases/" + encodeURIComponent(id),
    { headers: await serverApiHeaders('GET', '/client/releases/' + encodeURIComponent(id), { cookie: (await cookies()).toString() }), cache: "no-store" },
  );
  if (res.status === 404) notFound();
  if (res.status === 401) redirect("/publisher/login?returnTo=/publisher/releases");
  if (!res.ok) throw Error("Release unavailable");
  return res.json() as Promise<Draft>;
}

export async function releaseMediaData(id: string) {
  const res = await fetch(
    apiOrigin() + "/client/releases/" + encodeURIComponent(id) + "/media",
    { headers: await serverApiHeaders('GET', '/client/releases/' + encodeURIComponent(id) + '/media', { cookie: (await cookies()).toString() }), cache: "no-store" },
  );
  if (res.status === 404) notFound();
  if (res.status === 401) redirect("/publisher/login?returnTo=/publisher/releases");
  if (!res.ok) throw Error("Release media unavailable");
  return res.json() as Promise<import("./client-media").MediaState>;
}
