import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";
import path from "path";
import { fileURLToPath } from "url";

const withSerwist = withSerwistInit({
  swSrc: "src/sw.ts",
  swDest: "public/sw.js",
  // A reload on reconnect would wipe what someone is typing. Queries refetch and the
  // outbox syncs by themselves.
  reloadOnOnline: false,
  disable: process.env.NODE_ENV === "development",
});

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingRoot: projectRoot,
};

export default withSerwist(nextConfig);
