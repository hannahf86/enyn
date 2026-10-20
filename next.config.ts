import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Opt out of Next.js-managed AGENTS.md: no agent-rules block, no agent-feedback pass.
  agentRules: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
