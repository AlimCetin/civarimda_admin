import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Dinamik admin paneli icin standart App Router yapilandirmasi */
  reactStrictMode: true,
  experimental: {
    agentUpgrade: "security",
  },
};

export default nextConfig;
