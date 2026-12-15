import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */

  // Enable standalone output for Docker deployments
  output: 'standalone',

  // Tell Turbopack the correct project root to avoid false workspace detection
  // (suppresses warning caused by a package-lock.json in the user's home directory)
  turbopack: {
    root: __dirname,
  },

  // Allow large file uploads (recordings up to 3GB)
  experimental: {
    serverActions: {
      bodySizeLimit: '3gb',
    },
  },

  // Image optimization for production
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.amazonaws.com',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
    ],
  },
};

export default nextConfig;
