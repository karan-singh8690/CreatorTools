import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // NOTE: "standalone" removed — it is only needed for Docker/VPS deploys and
  // breaks `npm run build` on Vercel (the `cp -r .next/standalone ...` step).
  // Restore it (plus the cp steps in package.json) only for self-hosting.
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  serverExternalPackages: ['pdf-lib', 'pdfjs-dist', 'qrcode', 'qrcode-generator', '@napi-rs/canvas', 'tesseract.js'],
  // Allow the sandbox preview panel (served from *.space-z.ai) to load /_next/* dev assets
  allowedDevOrigins: ['*.space-z.ai', 'localhost', '127.0.0.1'],
  // Ship the yt-dlp binary (downloaded at install time by scripts/setup-ytdlp.mjs)
  // into the serverless function for the in-process video downloader.
  // Path key updated for the consolidated catch-all route (was
  // '/api/universal-downloader/**' when every route.ts was its own function).
  outputFileTracingIncludes: {
    '/api/universal-downloader/**': ['./bin/yt-dlp'],
  },
};

export default nextConfig;
