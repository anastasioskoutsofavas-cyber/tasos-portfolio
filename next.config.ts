import type { NextConfig } from "next";

// A static export: `next build` writes plain HTML, CSS and JS to out/, which is
// uploaded to the site's shared host. Cache Components and Partial Prefetching need a server,
// so they stay off.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
