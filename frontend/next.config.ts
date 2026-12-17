import path from "node:path";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  // Resolve visibility-dependent metadata before the response commits a status.
  const common = {
    logging: {incomingRequests:false,browserToTerminal:false,serverFunctions:false},
    htmlLimitedBots: /.*/,
    turbopack: {root: path.resolve(process.cwd(), "..")},
    async redirects() {
      return [
        { source: "/client/:path*", destination: "/publisher/:path*", permanent: true },
        { source: "/reader/login", destination: "/login", permanent: true },
      ];
    },
  };
  if (process.env.NODE_ENV==="production" && process.env.SHOW_DEMO_CONTENT==="true") throw Error("Invalid SHOW_DEMO_CONTENT");
  if (phase !== PHASE_DEVELOPMENT_SERVER) return common;
  const api = new URL(process.env.LOCAL_API_ORIGIN ?? "http://127.0.0.1:3100");
  if (api.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(api.hostname) ||
      api.username || api.password || api.pathname !== "/" || api.search || api.hash) {
    throw new Error("LOCAL_API_ORIGIN must be a loopback HTTP origin");
  }
  return { ...common, async rewrites() {
    return [{ source: "/api/public/:path*", destination: `${api.origin}/public/:path*` }];
  } };
}
