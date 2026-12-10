import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { apiOrigin } from "./public-api";
import type { Draft } from "./releases";
export async function releaseData(id: string) {
  const res = await fetch(
    apiOrigin() + "/client/releases/" + encodeURIComponent(id),
    { headers: { cookie: (await cookies()).toString() }, cache: "no-store" },
  );
  if (res.status === 404) notFound();
  if (res.status === 401) redirect("/login?returnTo=/client/releases");
  if (!res.ok) throw Error("Release unavailable");
  return res.json() as Promise<Draft>;
}

export async function releaseMediaData(id: string) {
  const res = await fetch(
    apiOrigin() + "/client/releases/" + encodeURIComponent(id) + "/media",
    { headers: { cookie: (await cookies()).toString() }, cache: "no-store" },
  );
  if (res.status === 404) notFound();
  if (res.status === 401) redirect("/login?returnTo=/client/releases");
  if (!res.ok) throw Error("Release media unavailable");
  return res.json() as Promise<import("./client-media").MediaState>;
}
