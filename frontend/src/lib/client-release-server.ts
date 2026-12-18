import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { apiOrigin } from "./public-api";
import { serverApiHeaders, serverApiSignal } from './server-api-headers';
import { articleKey, type Draft } from "./releases";
export async function releaseData(id: string, suffix = "") {
  if (!articleKey.test(id)) notFound();
  const res = await fetch(
    apiOrigin() + "/client/releases/" + encodeURIComponent(id),
    { headers: await serverApiHeaders('GET', '/client/releases/' + encodeURIComponent(id), { cookie: (await cookies()).toString() }), cache: "no-store", signal: serverApiSignal() },
  );
  if (res.status === 404) notFound();
  if (res.status === 401) redirect("/publisher/login?returnTo=/publisher/releases");
  if (!res.ok) throw Error("Release unavailable");
  const draft = await res.json() as Draft;
  if (draft.slug !== id) redirect("/publisher/releases/" + draft.slug + suffix);
  return draft;
}

export async function releaseMediaData(id: string) {
  const res = await fetch(
    apiOrigin() + "/client/releases/" + encodeURIComponent(id) + "/media",
    { headers: await serverApiHeaders('GET', '/client/releases/' + encodeURIComponent(id) + '/media', { cookie: (await cookies()).toString() }), cache: "no-store", signal: serverApiSignal() },
  );
  if (res.status === 404) notFound();
  if (res.status === 401) redirect("/publisher/login?returnTo=/publisher/releases");
  if (!res.ok) throw Error("Release media unavailable");
  return res.json() as Promise<import("./client-media").MediaState>;
}
