import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 允许外部图片域名（Fish Audio 封面图）
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "fish.audio",
      },
    ],
  },
  // 服务端外部包
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
