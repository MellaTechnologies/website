import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // Two root layouts (English and Amharic) mean there's no single layout to wrap a 404,
  // so app/global-not-found.tsx renders the site chrome itself.
  experimental: { globalNotFound: true },
};

export default nextConfig;
