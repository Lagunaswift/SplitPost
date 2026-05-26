import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,

  serverExternalPackages: ["firebase-admin", "@resvg/resvg-js", "@react-pdf/renderer"],

  async redirects() {
    return [
      {
        source: "/changelog",
        destination: "/roadmap",
        permanent: true,
      },
    ];
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        ],
      },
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
