import type { NextConfig } from "next";

// Pictures come from the WordPress media library (WORDPRESS_URL) and, before the import, from Behance's CDN.
const wp = process.env.WORDPRESS_URL ? new URL(process.env.WORDPRESS_URL) : null;

const nextConfig: NextConfig = {
  // A second build folder lets a production build run beside `next dev` (NEXT_DIST_DIR=.next-build).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "mir-s3-cdn-cf.behance.net" },
      ...(wp
        ? [
            {
              protocol: wp.protocol.replace(":", "") as "http" | "https",
              hostname: wp.hostname,
              port: wp.port,
              pathname: "/wp-content/uploads/**",
            },
          ]
        : []),
    ],
  },
};

export default nextConfig;
