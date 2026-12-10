import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  if (phase !== PHASE_DEVELOPMENT_SERVER) return {};
  const api = new URL(process.env.LOCAL_API_ORIGIN ?? "http://127.0.0.1:3100");
  if (api.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(api.hostname) ||
      api.username || api.password || api.pathname !== "/" || api.search || api.hash) {
    throw new Error("LOCAL_API_ORIGIN must be a loopback HTTP origin");
  }
  return { async rewrites() {
    return [{ source: "/api/:path*", destination: `${api.origin}/:path*` }];
  } };
}
