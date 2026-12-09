#!/usr/bin/env node
/**
 * Downloads the yt-dlp standalone Linux binary into ./bin/yt-dlp.
 *
 * Runs as part of `postinstall` so that on Vercel the binary exists at build
 * time and gets bundled into the serverless function via next.config
 * `outputFileTracingIncludes` for /api/universal-downloader/**.
 *
 * Fault-tolerant by design: if the download fails (offline dev, network
 * policy, GitHub hiccup) the script prints a warning and exits 0 so the
 * install/build never breaks. The downloader route returns a clear 503 when
 * the binary is missing.
 */
import { createWriteStream, existsSync, chmodSync, statSync } from 'fs'
import { pipeline } from 'stream/promises'
import { mkdir } from 'fs/promises'
import path from 'path'

const OUT_DIR = path.join(process.cwd(), 'bin')
const OUT = path.join(OUT_DIR, 'yt-dlp')

// Asset names across yt-dlp releases (newer first).
const URLS = [
  'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux',
  'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux_x86',
]

async function download(url, out) {
  const res = await fetch(url, { redirect: 'follow' })
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
  await pipeline(res.body, createWriteStream(out))
}

async function main() {
  if (existsSync(OUT)) {
    const size = statSync(OUT).size
    if (size > 1_000_000) {
      // Existing binary looks healthy — keep it (install is idempotent).
      chmodSync(OUT, 0o755)
      console.log(`[setup-ytdlp] existing binary ok (${(size / 1e6).toFixed(1)} MB)`)
      return
    }
  }

  await mkdir(OUT_DIR, { recursive: true })
  for (const url of URLS) {
    try {
      await download(url, OUT)
      const size = statSync(OUT).size
      if (size < 1_000_000) throw new Error('download too small')
      chmodSync(OUT, 0o755)
      console.log(`[setup-ytdlp] downloaded ${url.split('/').pop()} (${(size / 1e6).toFixed(1)} MB)`)
      return
    } catch (err) {
      console.warn(`[setup-ytdlp] failed: ${url} → ${err.message}`)
    }
  }
  console.warn('[setup-ytdlp] could not download yt-dlp — the video downloader will return 503 until it is available.')
}

main().catch((err) => {
  console.warn(`[setup-ytdlp] unexpected error (non-fatal): ${err.message}`)
})
