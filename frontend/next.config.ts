import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  allowedDevOrigins: ['172.21.208.1', 'localhost', '127.0.0.1'],
};

export default nextConfig;
