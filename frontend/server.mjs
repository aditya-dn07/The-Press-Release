import { createServer } from "node:http";
import { randomBytes, createHmac } from "node:crypto";
import { isIP } from "node:net";
import next from "next";
import { createRequire } from "node:module";
import privacy from "../scripts/privacy-log.cjs";
privacy.install();
const args = process.argv.slice(2),
  option = (name, fallback) => {
    const i = args.indexOf(name);
    return i < 0 ? fallback : args[i + 1];
  };
const dev = args.includes("--dev"),
  hostname = option("--hostname", "127.0.0.1"),
  port = Number(option("--port", process.env.PORT ?? "3000"));
process.env.NODE_ENV = dev ? "development" : "production";
createRequire(import.meta.url)("@next/env").loadEnvConfig(process.cwd(), dev);
const key = randomBytes(32).toString("base64url");
process.env.PREVIEW_ENTRY_KEY = key;
const shared = (globalThis[Symbol.for("tpr.preview.responses")] = new Map());
const signature = (v) => createHmac("sha256", key).update(v).digest("hex");
const api = new URL(process.env.PUBLIC_API_BASE_URL ?? "http://127.0.0.1:3100");
if (
  api.protocol !== "http:" ||
  !["127.0.0.1", "localhost", "[::1]"].includes(api.hostname) ||
  api.username ||
  api.password ||
  api.pathname !== "/" ||
  api.search ||
  api.hash
)
  throw Error("Invalid local API origin");
const headers = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};
const missing = JSON.stringify({
  code: "not_found",
  message: "Resource unavailable",
});
const app = next({ dev, hostname, port });
await app.prepare();
const handle = app.getRequestHandler();
const server = createServer(async (req, res) => {
  const peer = req.socket.remoteAddress ?? "";
  for (const name of [
    "x-preview-client-address",
    "x-preview-entry-signature",
    "x-preview-ticket",
  ])
    delete req.headers[name];
  if (isIP(peer)) {
    req.headers["x-preview-client-address"] = peer;
    req.headers["x-preview-entry-signature"] = signature(peer);
  }
  const pathname = (req.url ?? "/").split("?")[0];
  let ticket;
  const lower = pathname.toLowerCase().replace(/^[/]+/, "/");
  const preview = lower.startsWith("/preview"),
    media = lower.startsWith("/api/preview");
  if (preview || media) {
    for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  }
  try {
    if (
      media &&
      (req.method !== "GET" ||
        (req.url ?? "").includes("?") ||
        !new RegExp(
          "^/api/preview/[A-Za-z0-9_-]{43}/media/[A-Za-z0-9_-]{22,86}/(thumb|hero|social)$",
        ).test(pathname))
    ) {
      res.writeHead(404, {
        "Content-Type": "application/json",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      });
      res.end(missing);
      return;
    }
    if (preview) {
      // Reject invalid capabilities before Next can serialise params into an error page.
      const match = /^\/preview\/([A-Za-z0-9_-]{43})$/.exec(pathname);
      if (req.method !== "GET" || !match || (req.url ?? "").includes("?")) {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(missing);
        return;
      }
      const result = await fetch(api.origin + "/preview/" + match[1], {
        headers: { "x-preview-client-address": peer },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(8000),
      });
      if (!result.ok) {
        res.writeHead(result.status, {
          "Content-Type": "application/json",
          ...(result.headers.has("retry-after")
            ? { "Retry-After": result.headers.get("retry-after") }
            : {}),
        });
        res.end(await result.text());
        return;
      }
      ticket = randomBytes(16).toString("hex");
      shared.set(ticket, await result.json());
      req.headers["x-preview-ticket"] = ticket;
    }
    await handle(req, res);
  } catch {
    if (!res.headersSent)
      res.writeHead(503, { "Content-Type": "application/json", ...headers });
    res.end(
      JSON.stringify({ code: "unavailable", message: "Service unavailable" }),
    );
  } finally {
    if (ticket) shared.delete(ticket);
  }
});
server.listen(port, hostname, () =>
  console.info("Local Next entry listening on port " + port),
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () => {
    server.close();
    void app.close().finally(() => process.exit(0));
  });
