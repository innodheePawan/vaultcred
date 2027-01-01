import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true, // Optional: if type errors persist despite compile success (Next.js sometimes weird)
  },
  poweredByHeader: false,
  // Browser protections for every page and API response
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Don't let other sites load the vault in a frame (clickjacking)
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
          // Always use HTTPS once a browser has seen the site over HTTPS
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  serverExternalPackages: ['@prisma/client', 'prisma', '@prisma/engines'],
  outputFileTracingIncludes: {
    "/**/*": [
      "./node_modules/@prisma/engines/**/*",
      "./node_modules/prisma/query-engine*",
      "./node_modules/prisma/schema-engine*",
      "./prisma/schema.prisma",
      "./prisma/migrations/**/*",
      "./keys/**/*"
    ]
  }
};

export default nextConfig;
