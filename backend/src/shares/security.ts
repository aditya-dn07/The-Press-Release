import { shareLimits } from "../media/policy.js";
import { HttpException } from "@nestjs/common";
import { isIP } from "node:net";
import type { IncomingMessage } from "node:http";
import { signedClientAddress } from '../gateway.js';
export const shareHeaders = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; sandbox",
};
export const shareMissing = {
  code: "not_found",
  message: "Resource unavailable",
};
export const shareLimited = {
  code: "rate_limited",
  message: "Too many requests",
};
export class ShareRate extends HttpException {
  constructor(public readonly retryAfter: number) {
    super("Too many requests", 429);
  }
}
export function clientAddress(
  req: Pick<IncomingMessage, "headers" | "socket"> & Partial<Pick<IncomingMessage, 'method' | 'url'>>,
) {
  const normal = (s: string) =>
    s.startsWith("::ffff:") ? s.slice(7) : s.toLowerCase();
  const peer = normal(req.socket.remoteAddress ?? "unknown");
  const signed = signedClientAddress(req);
  if (signed) return normal(signed);
  const loop = peer === "::1" || (isIP(peer) === 4 && peer.startsWith("127."));
  const forwarded = req.headers["x-preview-client-address"];
  return process.env.NODE_ENV !== 'production' && loop && typeof forwarded === "string" && isIP(forwarded)
    ? normal(forwarded)
    : peer;
}
export class ShareLimiter {
  private buckets = new Map<string, { until: number; n: number }>();
  take(key: string, cap: number = shareLimits.lookupsPerMinute, window = 60000) {
    const now = Date.now();
    for (const [k, b] of this.buckets)
      if (b.until <= now) this.buckets.delete(k);
    let b = this.buckets.get(key);
    if (!b) {
      if (this.buckets.size >= 10000) throw new ShareRate(60);
      b = { until: now + window, n: 0 };
      this.buckets.set(key, b);
    }
    if (++b.n > cap)
      throw new ShareRate(Math.max(1, Math.ceil((b.until - now) / 1000)));
  }
}
export const previewLimiter = new ShareLimiter();
