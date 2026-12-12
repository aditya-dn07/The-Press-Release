import { apiOrigin } from "@/lib/public-api";
import {gatewayHeaders,hostedClientAddress} from "@/lib/hosted-gateway";
import {serverApiSignal} from '@/lib/server-api-headers';
export const maxDuration = 60;
export const dynamic = "force-dynamic";
async function media(
  request: Request,
  { params }: { params: Promise<{ publicId: string; variant: string }> },
) {
  const { publicId, variant } = await params;
  try {
    const headers = new Headers();
    const tag = request.headers.get("if-none-match");
    if (tag) headers.set("if-none-match", tag);
    if (process.env.VERCEL === '1') {
      const client = hostedClientAddress(request.headers);
      if (!client) throw new Error('Gateway unavailable');
      const path = '/public/media/' + encodeURIComponent(publicId) + '/' + encodeURIComponent(variant);
      for (const [key, value] of Object.entries(gatewayHeaders(request.method, path, client))) headers.set(key, value);
    }
    const result = await fetch(
      apiOrigin() +
        "/public/media/" +
        encodeURIComponent(publicId) +
        "/" +
        encodeURIComponent(variant),
      {
        headers,
        method: request.method,
        cache: "no-store",
        redirect: "error",
        signal: serverApiSignal(10000),
      },
    );
    const out = new Headers();
    for (const k of [
      "content-type",
      "cache-control",
      "content-security-policy",
      "x-content-type-options",
      "cross-origin-resource-policy",
      "content-disposition",
      "etag",
    ]) {
      const v = result.headers.get(k);
      if (v) out.set(k, v);
    }
    return new Response(result.body, { status: result.status, headers: out });
  } catch {
    return Response.json(
      { message: "Media unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
export { media as GET, media as HEAD };
