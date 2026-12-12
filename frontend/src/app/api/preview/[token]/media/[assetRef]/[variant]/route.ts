import { previewClient } from "@/lib/preview-entry";
import { apiOrigin } from "@/lib/public-api";
export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; sandbox",
};
export async function GET(
  request: Request,
  {
    params,
  }: { params: Promise<{ token: string; assetRef: string; variant: string }> },
) {
  const { token, assetRef, variant } = await params,
    client = previewClient(request.headers);
  const missing = () =>
    Response.json(
      { code: "not_found", message: "Resource unavailable" },
      { status: 404, headers },
    );
  if (
    !client ||
    new URL(request.url).search ||
    !/^[A-Za-z0-9_-]{43}$/.test(token) ||
    !/^[A-Za-z0-9_-]{22,86}$/.test(assetRef) ||
    !["thumb", "hero", "social"].includes(variant)
  )
    return missing();
  try {
    const result = await fetch(
      apiOrigin() + "/preview/" + token + "/media/" + assetRef + "/" + variant,
      {
        headers: { "x-preview-client-address": client },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(8000),
      },
    );
    const responseHeaders = new Headers(headers);
    for (const key of ["content-type", "content-disposition", "retry-after"]) {
      const v = result.headers.get(key);
      if (v) responseHeaders.set(key, v);
    }
    return new Response(result.body, {
      status: result.status,
      headers: responseHeaders,
    });
  } catch {
    return missing();
  }
}
