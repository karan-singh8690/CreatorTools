#!/usr/bin/env node
/**
 * Combined postinstall: environment-specific Prisma client generation +
 * yt-dlp binary provisioning. Each step is fault-tolerant so a partial
 * environment never breaks `npm install` on Vercel.
 */
import { spawnSync } from 'child_process'

function run(cmd, args) {
  const res = spawnSync(cmd, args, { stdio: 'inherit', shell: false })
  if (res.status !== 0) {
    console.warn(`[postinstall] ${cmd} ${args.join(' ')} exited with ${res.status} (non-fatal)`)
  }
}

// 1. Prisma client — picks prisma/schema.prisma (SQLite, `file:` URLs) or
//    prisma/schema.postgres.prisma (Postgres on Vercel) from DATABASE_URL.
run('node', ['scripts/prisma-generate.mjs'])

// 2. yt-dlp binary for the in-process Universal Video Downloader.
run('node', ['scripts/setup-ytdlp.mjs'])

console.log('[postinstall] done')
