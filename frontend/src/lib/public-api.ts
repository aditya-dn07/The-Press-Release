import type {Rich} from "../../../backend/src/releases/format";
import type {ArticleMedia} from "./media-types";
import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { fetchServerRead, serverApiHeaders, serverApiSignal } from './server-api-headers';
import { retryAfterMs } from './retry-after';

export type Card = {seoTitle?:string;seoDescription?:string; image?:{publicId:string;altText:string;url:string;width:number;height:number}|null;  slug: string; title: string; summary: string | null; publishedAt: string; company: string; newsroom: string | null; isDemo: boolean };
export type Results = {items: Card[]; next: string | null; previous: string | null};
export type Category = {slug: string; name: string; count: number; kind: "region" | "city" | "industry" | "topic" | "tag"};
export type Room = {logo?:{publicId:string;altText:string;url:string;width:number;height:number}|null;slug: string; name: string; isDemo: boolean;description?:string;website?:string|null;socialLinks?:string[]};
export type Query = Record<string, string | string[] | undefined>;
export type Detail = Card & {body: string | null;bodyRich?:Rich;media:ArticleMedia};
export type SlugProps = {params: Promise<{slug:string}>};
export type ListProps = {searchParams: Promise<Query>};

export function apiOrigin() {
  const url = new URL(process.env.PUBLIC_API_BASE_URL ?? "http://127.0.0.1:3100");
  const local = ["127.0.0.1","localhost","[::1]"].includes(url.hostname);
  if ((url.protocol !== "https:" && !(url.protocol === "http:" && local)) || !url.hostname ||
      url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw Error("Invalid PUBLIC_API_BASE_URL");
  return url.origin;
}
export class PublicApiError extends Error {
  constructor(readonly status: number, readonly retryAfter?: number) { super("Public archive request failed"); }
}
export function publicApiUnavailable(error: unknown) {
  return error instanceof PublicApiError ? error.status >= 500
    : error instanceof TypeError || (error instanceof DOMException && ['TimeoutError','AbortError'].includes(error.name));
}
export function parameters(query: Query) {
  const p = new URLSearchParams();
  for (const k of ["sort","q","topic","tag","industry","region","city","from","to","featured","page"]) {
    const value = query[k];
    if (typeof value === "string" && value) p.set(k,value);
  }
  return p;
}
// Metadata, layout and content share one deadline for the public entry response.
const entryDeadline = cache(() => AbortSignal.timeout(1800));

// React deduplicates identical reads within a server render; visibility is checked again on the next request.
const read = cache(async (url: string, entryPage: boolean): Promise<unknown> => {
  const signal = entryPage ? entryDeadline() : serverApiSignal();
  const res = await fetchServerRead(url, {
    headers: await serverApiHeaders('GET', new URL(url).pathname + new URL(url).search),
    cache:"no-store", signal, redirect:"error",
  });
  if (!res.ok) {
    await res.body?.cancel().catch(() => {});
    throw new PublicApiError(res.status, retryAfterMs(res.headers.get('retry-after')));
  }
  if (!res.headers.get('content-type')?.includes('application/json')) {
    await res.body?.cancel().catch(() => {});
    throw new PublicApiError(502);
  }
  return res.json();
});
export async function api<T>(path: string, params?: URLSearchParams): Promise<T> {
  return await read(apiOrigin()+"/public/"+path+(params?.size ? "?"+params : ""), false) as T;
}
// Known public entry pages can render their shell while live data wakes up.
export async function entryApi<T>(path: string, params?: URLSearchParams): Promise<T> {
  return await read(apiOrigin()+"/public/"+path+(params?.size ? "?"+params : ""), process.env.VERCEL === '1') as T;
}
export async function resource<T>(path: string, params?: URLSearchParams) {
  try { return await api<T>(path,params); }
  catch (e) { if (e instanceof PublicApiError && e.status === 404) notFound(); throw e; }
}
export async function category(type: "industries"|"locations"|"categories"|"tags", slug: string) {
  const all = await api<Category[]>(type);
  const selected = all.find(item => item.slug === slug);
  if (!selected) notFound();
  const meta=await api<{seoTitle?:string;seoDescription?:string;description?:string;descriptionRich?:Rich;icon?:string}>('terms/'+type+'/'+encodeURIComponent(slug));
  return {...selected,...meta};
}
