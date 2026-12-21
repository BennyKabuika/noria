import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle for the on-premise Docker image.
  output: "standalone",
  // Dev only: lets the app be opened from the LAN address (e.g. http://192.168.x.x:3000), not just localhost.
  allowedDevOrigins: ["192.168.129.5"],
  // Migrations are read at runtime by the server.
  outputFileTracingIncludes: { "/**": ["./drizzle/**/*"] },
  // Native / WASM server-only packages must not be bundled.
  serverExternalPackages: [
    "@electric-sql/pglite",
    "@electric-sql/pglite-pgvector",
    "pg",
    "exceljs",
    "mammoth",
    "pdfjs-dist",
    "bcryptjs",
  ],
  experimental: {
    serverActions: { bodySizeLimit: "25mb" },
  },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
