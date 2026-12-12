import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
export function previewClient(headers: Headers) {
  const value = headers.get("x-preview-client-address") ?? "",
    supplied = headers.get("x-preview-entry-signature") ?? "",
    key = process.env.PREVIEW_ENTRY_KEY;
  if (!key || !isIP(value) || !/^([a-f0-9]{64})$/.test(supplied)) return null;
  const digest = createHmac("sha256", key).update(value).digest("hex");
  return timingSafeEqual(Buffer.from(supplied), Buffer.from(digest))
    ? value
    : null;
}
