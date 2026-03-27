import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,

  serverExternalPackages: ["firebase-admin", "@resvg/resvg-js"],

  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate" },
          { key: "Pragma", value: "no-cache" },
        ],
      },
    ];
  },
};

export default nextConfig;
