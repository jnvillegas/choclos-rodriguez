import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dynamic auth + live DB reads on every request for the MVP; no prerender/cache shell needed.
  cacheComponents: false,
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
