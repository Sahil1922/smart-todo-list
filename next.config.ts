import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is off: the Cloudflare Workers runtime (via OpenNext) hangs on it,
  // and this app does not need it since all user data lives in the browser.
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
