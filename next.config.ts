import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pictures in an audit are sent one at a time; each is made smaller in the browser first.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
};

export default nextConfig;
