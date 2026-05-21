import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Don't block the build on TypeScript errors. Handy while learning.
  typescript: {
    ignoreBuildErrors: true,
  },
  // Basic security headers applied to every page.
  headers: async () => [
    {
      source: '/(.*)',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    },
  ],
};

export default nextConfig;
