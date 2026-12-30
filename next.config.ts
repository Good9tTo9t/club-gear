import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Production: plain static files in ./out, served by the Cloudflare Worker.
// Development: `next dev` forwards /api to `wrangler dev` on port 8787.
const nextConfig: NextConfig = {
  trailingSlash: true,
  images: { unoptimized: true },
  ...(isDev
    ? {
        skipTrailingSlashRedirect: true,
        rewrites: async () => [
          { source: "/api/:path*", destination: "http://127.0.0.1:8787/api/:path*" },
        ],
      }
    : { output: "export" as const }),
};

export default nextConfig;
