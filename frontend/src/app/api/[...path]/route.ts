import { mediaLimits } from "../../../../../backend/src/media/policy";
import { apiOrigin } from "@/lib/public-api";
import { gatewayHeaders, hostedClientAddress } from '@/lib/hosted-gateway';
import { serverApiSignal } from '@/lib/server-api-headers';
import { nativeForm } from '@/lib/native-form';
export const maxDuration = 60;
async function proxy(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const segments = (await params).path;
  if (segments.some((s) => !/^[-a-zA-Z0-9_]+$/.test(s)))
    return new Response(null, { status: 404 });
  const path = segments.join("/");
  const native = request.method === 'POST' &&
    request.headers.get('content-type')?.split(';', 1)[0].toLowerCase() === 'application/x-www-form-urlencoded';
  if (
    !(native && path === 'contact') &&
    !/^(health(?:\/ready)?|me|auth\/(register|login|staff-login|verify-email|verification\/resend|password-reset\/(request|confirm)|logout|mfa\/(?:enrol\/(?:begin|confirm)|verify|backup-codes\/regenerate)|sessions(?:\/[a-f0-9-]+)?)|admin(?:\/.*)?|staff(?:\/.*)?|reader(?:\/.*)?|client(?:\/.*)?|organisations\/[a-f0-9-]+\/invitations\/accept)$/.test(
      path,
    )
  )
    return new Response(null, { status: 404 });
  const write = !["GET", "HEAD"].includes(request.method);
  const expectedOrigin =
    new URL(request.url).protocol + "//" + request.headers.get("host");
  if (write && request.headers.get("origin") !== expectedOrigin)
    return new Response(null, { status: 403 });
  if (native) return nativeForm(request, path);
  const headers = new Headers();
  for (const key of ["cookie", "content-type", "x-csrf-token", "origin"]) {
    const value = request.headers.get(key);
    if (value) headers.set(key, value);
  }
  const multipart =
    write &&
    (request.headers.get("content-type") ?? "")
      .toLowerCase()
      .startsWith("multipart/form-data");
  if (multipart && !(path==="admin/media"&&request.method==="POST") && !/^client\/(?:releases\/[a-f0-9-]+\/media(?:\/[a-f0-9-]+\/restore)?|logo)$/.test(path))
    return new Response(null, { status: 404 });
  const cap = mediaLimits.fileBytes + mediaLimits.multipartOverhead;
  const length = request.headers.get("content-length");
  if (multipart && length && (!/^\d+$/.test(length) || Number(length) > cap))
    return Response.json(
      { code: "too_large", message: "Request too large" },
      { status: 413 },
    );
  let tooLarge = false,
    total = 0;
  const body = multipart
    ? request.body?.pipeThrough(
        new TransformStream<Uint8Array, Uint8Array>({
          transform(chunk, controller) {
            total += chunk.byteLength;
            if (total > cap) {
              tooLarge = true;
              controller.error(new Error("Upload limit"));
            } else controller.enqueue(chunk);
          },
        }),
      )
    : undefined;
  try {
    if (process.env.VERCEL === '1') {
      const client = hostedClientAddress(request.headers);
      if (!client) throw new Error('Gateway unavailable');
      for (const [key, value] of Object.entries(gatewayHeaders(request.method, '/' + path + new URL(request.url).search, client)))
        headers.set(key, value);
    }
    const init: RequestInit & { duplex?: "half" } = {
      method: request.method,
      headers,
      body: multipart ? body : write ? await request.text() : undefined,
      cache: "no-store",
      redirect: "error",
      signal: serverApiSignal(30000),
      ...(multipart ? { duplex: "half" as const } : {}),
    };
    const res = await fetch(
      apiOrigin() + "/" + path + new URL(request.url).search,
      init,
    );
    const responseHeaders = new Headers({ "Cache-Control": "no-store" });
    for (const key of [
      "content-type",
      "content-disposition",
      "set-cookie",
      "x-content-type-options",
      "content-security-policy",
      "etag",
      "retry-after",
    ]) {
      const value = res.headers.get(key);
      if (value) responseHeaders.set(key, value);
    }
    return new Response(res.body, {
      status: res.status,
      headers: responseHeaders,
    });
  } catch {
    if (tooLarge)
      return Response.json(
        { code: "too_large", message: "Request too large" },
        { status: 413 },
      );
    return Response.json({ message: "Service unavailable" }, { status: 503 });
  }
}
export {
  proxy as GET,
  proxy as POST,
  proxy as PATCH,
  proxy as PUT,
  proxy as DELETE,
};
