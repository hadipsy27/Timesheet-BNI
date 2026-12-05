import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "exceljs",
    "@prisma/client",
    "pdf-parse",
    "pdfjs-dist",
    "@napi-rs/canvas",
  ],
  // pdf-parse memuat worker dan binary canvas secara dinamis, sehingga
  // file-nya harus ikut di-trace ke serverless function di Vercel.
  outputFileTracingIncludes: {
    "/api/timesheets/[id]/parse-digihc": [
      "./node_modules/pdf-parse/**",
      "./node_modules/pdfjs-dist/**",
      "./node_modules/@napi-rs/**",
    ],
  },
};

export default nextConfig;
