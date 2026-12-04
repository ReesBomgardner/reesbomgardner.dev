import type { NextConfig } from "next";

// The site is built as static files (out/) and served by Cloudflare
// (wrangler.jsonc). Security headers live in public/_headers and old
// project addresses in public/_redirects, which Cloudflare applies.
const nextConfig: NextConfig = {
  output: "export",
  reactCompiler: true,
  // Don't write AGENTS.md (instructions for AI coding agents) on every
  // `next dev`, and with these off, remove it if it's there.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  allowedDevOrigins: process.env.DEV_ORIGIN ? [process.env.DEV_ORIGIN] : [],
  devIndicators: false,
  images: {
    // A static site has no server to resize images; they're already WebP.
    unoptimized: true,
  },
};

export default nextConfig;
