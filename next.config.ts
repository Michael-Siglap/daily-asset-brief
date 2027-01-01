import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The app never uses next/image, so don't expose the image optimizer endpoint.
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
    ];
  },
};

export default nextConfig;
