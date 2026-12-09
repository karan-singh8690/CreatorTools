import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  serverExternalPackages: ['pdf-lib', 'pdfjs-dist', 'qrcode', 'qrcode-generator', '@napi-rs/canvas', 'tesseract.js'],
  // Allow the sandbox preview panel (served from *.space-z.ai) to load /_next/* dev assets
  allowedDevOrigins: ['*.space-z.ai', 'localhost', '127.0.0.1'],
  turbopack: {},
  // Ship the yt-dlp binary (downloaded at install time by scripts/setup-ytdlp.mjs)
  // into the serverless function for the in-process video downloader.
  outputFileTracingIncludes: {
    '/api/universal-downloader/**': ['./bin/yt-dlp'],
  },
};

export default nextConfig;
