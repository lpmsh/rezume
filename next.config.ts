import type { NextConfig } from "next";
import { RESERVED_SLUGS } from "./src/lib/slugs";

const NOINDEX_HEADERS = [
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
];

// Top-level paths that are never user resume slugs: reserved slugs plus real
// app routes that aren't reserved (e.g. /guides).
const NON_RESUME_TOP_LEVEL = [...RESERVED_SLUGS, "guides"];

// User resume pages and files must never be indexed. PDFs and images can't
// carry a meta robots tag, so send X-Robots-Tag on every per-user resume URL.
const RESUME_SLUG = `(?!(?:${NON_RESUME_TOP_LEVEL.join("|")})$)[a-z0-9][a-z0-9-]{1,28}[a-z0-9]`;

const nextConfig: NextConfig = {
  turbopack: {
    resolveAlias: {
      canvas: "./empty-module.ts",
    },
  },
  webpack: (config) => {
    // react-pdf needs canvas excluded in the browser bundle
    config.resolve.alias.canvas = false;
    return config;
  },
  async headers() {
    return [
      { source: `/:slug(${RESUME_SLUG})`, headers: NOINDEX_HEADERS },
      { source: `/:slug(${RESUME_SLUG})/pdf`, headers: NOINDEX_HEADERS },
      { source: "/api/og/:slug", headers: NOINDEX_HEADERS },
      { source: "/api/resumes/:path*", headers: NOINDEX_HEADERS },
    ];
  },
};

export default nextConfig;
