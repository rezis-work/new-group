import type { NextConfig } from "next";

const RUST_BACKEND = (
  process.env.RUST_BACKEND_URL ?? "http://127.0.0.1:8080"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "www.newgroup.ge",
      },
    ],
  },
  transpilePackages: ["three"],
  async rewrites() {
    return [
      { source: "/api/health", destination: `${RUST_BACKEND}/api/health` },
      { source: "/api/projects", destination: `${RUST_BACKEND}/api/projects` },
      {
        source: "/api/projects/:slug",
        destination: `${RUST_BACKEND}/api/projects/:slug`,
      },
      { source: "/api/units", destination: `${RUST_BACKEND}/api/units` },
      { source: "/api/leads", destination: `${RUST_BACKEND}/api/leads` },
      {
        source: "/api/newsletter",
        destination: `${RUST_BACKEND}/api/newsletter`,
      },
      {
        source: "/api/admin/:path*",
        destination: `${RUST_BACKEND}/api/admin/:path*`,
      },
    ];
  },
};

export default nextConfig;
