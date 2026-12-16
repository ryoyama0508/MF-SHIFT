import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  outputFileTracingIncludes: {
    "/api/convert": ["./data/**/*"],
    "/api/members": ["./data/**/*"],
    "/api/members/import": ["./data/**/*"],
    "/api/members/exclude": ["./data/**/*"],
  },
};

export default nextConfig;
