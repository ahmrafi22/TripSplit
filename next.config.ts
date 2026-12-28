import type { NextConfig } from "next";

// Changes with every deployment, so devices know when to save the new version for offline use.
// Kept in the environment because the build loads this file more than once.
process.env.APP_VERSION ??= process.env.VERCEL_GIT_COMMIT_SHA ?? Date.now().toString(36);

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_APP_VERSION: process.env.APP_VERSION,
  },
};

export default nextConfig;
