import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enables forbidden() so admin-only pages return a real HTTP 403 to signed-in non-admins.
  experimental: { authInterrupts: true },
};

export default nextConfig;
