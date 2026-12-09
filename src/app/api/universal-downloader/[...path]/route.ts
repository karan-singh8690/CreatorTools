/**
 * In-process Universal Video Downloader — no external service needed.
 *
 * Previously this route proxied to a Python yt-dlp microservice on
 * 127.0.0.1:8766, which only worked in Docker/local deployments and never on
 * Vercel. This implementation runs the yt-dlp binary directly inside the
 * Next.js Node.js runtime, so it works on Vercel serverless (the binary is
 * downloaded at install time by scripts/setup-ytdlp.mjs and bundled into the
 * function via next.config `outputFileTracingIncludes`).
 *
 * Endpoints (same contract the frontend already uses):
 *   GET  /api/universal-downloader/api/challenge  → { seed, difficulty }
 *   POST /api/universal-downloader/api/redeem     → { success, token }
 *   POST /api/universal-downloader/api/info       → { platform, title, ... formats }
 *   GET  /api/universal-downloader/api/download   → binary stream
 *
 * Anti-abuse: proof-of-work challenge + short-lived signed tokens. All state
 * is self-contained (HMAC-signed) so it works across separate serverless
 * instances — challenge and redeem may be served by different lambdas.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createHmac, createHash, timingSafeEqual, randomBytes } from 'crypto'
import { spawn, execFile } from 'child_process'
import { existsSync } from 'fs'
import path from 'path'
import { Readable } from 'stream'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

// ─── Config ────────────────────────────────────────────────────────────────
const POW_DIFFICULTY_BITS = 19 // ~500ms of browser work
const CHALLENGE_TTL_MS = 2 * 60 * 1000
const TOKEN_TTL_SEC = 10 * 60 // token valid 10 minutes (frontend refreshes)
const MAX_URL_LENGTH = 4096
const MAX_TITLE_PARAMS = 300
const YTDLP_TIMEOUT_MS = 45_000

const SECRET =
  process.env.DOWNLOADER_SECRET || process.env.TERABOX_SESSION_SECRET || 'creatortools-downloader-dev-secret'

// ─── yt-dlp binary resolution ──────────────────────────────────────────────
let resolvedBinary: string | null | undefined

function findYtDlpBinary(): string | null {
  if (resolvedBinary !== undefined) return resolvedBinary
  const candidates = [
    process.env.YTDLP_PATH, // explicit override
    path.join(process.cwd(), 'bin', 'yt-dlp'), // downloaded at install (Vercel + sandbox)
  ]
  for (const c of candidates) {
    if (c && existsSync(c)) {
      resolvedBinary = c
      return c
    }
  }
  resolvedBinary = null
  return null
}

// ─── HMAC helpers (same style as terabox-session) ───────────────────────────
function sign(data: string): string {
  return createHmac('sha256', SECRET).update(data).digest('base64url')
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

// ─── Proof-of-work verification ────────────────────────────────────────────
function hasLeadingZeroBits(buf: Buffer, difficulty: number): boolean {
  const whole = Math.floor(difficulty / 8)
  const rest = difficulty % 8
  for (let i = 0; i < whole; i++) {
    if (buf[i] !== 0) return false
  }
  return rest === 0 || (buf[whole] >> (8 - rest)) === 0
}

function powOk(seed: string, nonce: string, difficulty: number): boolean {
  // Must be plain SHA-256 — the browser frontend solves this with
  // crypto.subtle.digest('SHA-256', `${seed}${nonce}`).
  const digest = createHash('sha256').update(`${seed}${nonce}`).digest()
  return hasLeadingZeroBits(digest, difficulty)
}

// ─── Challenge & token ─────────────────────────────────────────────────────
/**
 * The challenge is a self-contained signed payload:
 *   seed = base64url({ salt, exp }) + '.' + hmac(body)
 * The client solves PoW(sha256(seed+nonce) with N leading zero bits) and posts
 * { seed, nonce } to redeem. Redeem verifies the signature + expiry + PoW and
 * returns a token `${expSec}:${hmac(expSec)}`.
 */
function makeChallenge(): { seed: string; difficulty: number } {
  const payload = JSON.stringify({
    salt: randomBytes(16).toString('hex'),
    exp: Date.now() + CHALLENGE_TTL_MS,
  })
  const body = Buffer.from(payload, 'utf8').toString('base64url')
  return { seed: `${body}.${sign(body)}`, difficulty: POW_DIFFICULTY_BITS }
}

function verifyChallenge(seed: string): boolean {
  const dotIdx = seed.lastIndexOf('.')
  if (dotIdx <= 0) return false
  const body = seed.slice(0, dotIdx)
  const sig = seed.slice(dotIdx + 1)
  if (!safeEqual(sig, sign(body))) return false
  try {
    const { exp } = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
    return Number(exp) > Date.now()
  } catch {
    return false
  }
}

function makeToken(): string {
  const expSec = Math.floor(Date.now() / 1000) + TOKEN_TTL_SEC
  return `${expSec}:${sign(String(expSec))}`
}

function verifyToken(token: string | null): boolean {
  if (!token) return false
  const colonIdx = token.indexOf(':')
  if (colonIdx <= 0) return false
  const expSec = token.slice(0, colonIdx)
  const sig = token.slice(colonIdx + 1)
  if (!/^\d+$/.test(expSec) || !safeEqual(sig, sign(expSec))) return false
  return Number(expSec) * 1000 > Date.now()
}

// ─── yt-dlp invocation helpers ─────────────────────────────────────────────
interface YtFormat {
  format_id: string
  ext?: string
  protocol?: string
  height?: number
  fps?: number
  filesize?: number | null
  filesize_approx?: number | null
  format_note?: string
  vcodec?: string
  acodec?: string
  resolution?: string
}

interface YtInfoJson {
  extractor_key?: string
  title?: string
  uploader?: string
  duration?: number
  thumbnail?: string
  formats?: YtFormat[]
  ext?: string
  _type?: string
  entries?: YtInfoJson[]
}

/** Run yt-dlp and return stdout as a string (JSON) or throw with its stderr message. */
function runYtDlpJson(args: string[], url: string): Promise<YtInfoJson> {
  return new Promise((resolve, reject) => {
    const bin = findYtDlpBinary()
    if (!bin) {
      reject(new Error('Downloader backend is not provisioned on this deployment.'))
      return
    }
    const child = execFile(
      bin,
      [...args, '--no-playlist', '--no-warnings', '--ignore-config', '--socket-timeout', '15', url],
      { timeout: YTDLP_TIMEOUT_MS, maxBuffer: 32 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          const msg =
            (stderr || err.message)
              .split('\n')
              .find((l) => l.startsWith('ERROR:'))
              ?.replace(/^ERROR:\s*/, '') || 'Could not extract this video. The site may be blocking server access.'
          reject(new Error(msg))
          return
        }
        try {
          resolve(JSON.parse(stdout as string))
        } catch {
          reject(new Error('Could not parse video information.'))
        }
      }
    )
    void child
  })
}

function sanitizePlatform(url: URL): string {
  const host = url.hostname.replace(/^www\./, '').split('.')[0]
  return host || 'video'
}

function sanitizeFilename(name: string | undefined, fallback: string): string {
  const base = (name || '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/[^\w.\-() ]+/g, '_')
    .replace(/_{2,}/g, '_')
    .trim()
    .slice(0, MAX_TITLE_PARAMS)
  return base || fallback
}

/** Map yt-dlp JSON to the frontend's VideoInfo shape. */
function toVideoInfo(json: YtInfoJson, platform: string) {
  const formats = (json.formats || [])
    // Only formats yt-dlp can download WITHOUT ffmpeg are usable (Vercel has
    // no ffmpeg): direct http(s) streams and m3u8_native (yt-dlp's built-in
    // HLS downloader). ffmpeg-dependent HLS/DASH protocols are excluded.
    .filter((f) => {
      const proto = (f.protocol || '').toLowerCase()
      return proto === 'https' || proto === 'http' || proto === '' || proto === 'm3u8_native'
    })
    .filter((f) => f.format_id && f.vcodec !== 'none')
    .sort((a, b) => (b.height || 0) - (a.height || 0))
    .slice(0, 30)
    .map((f) => {
      const proto = (f.protocol || '').toLowerCase()
      // m3u8_native streams are delivered as a raw MPEG-TS stream (no
      // ffmpeg remux available) — label them .ts so players open them right.
      const ext = proto === 'm3u8_native' ? 'ts' : f.ext || 'mp4'
      return {
        format_id: f.format_id,
        ext,
        height: f.height ?? null,
        fps: f.fps ?? null,
        filesize: f.filesize ?? f.filesize_approx ?? null,
        format_note: proto === 'm3u8_native' ? f.format_note || 'HLS' : f.format_note || undefined,
      }
    })

  return {
    platform: (json.extractor_key || platform).toLowerCase(),
    title: json.title || 'video',
    uploader: json.uploader || '',
    duration: json.duration ?? null,
    thumbnail: json.thumbnail || null,
    formats,
  }
}

// ─── Route handler ──────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  const segments = (req.nextUrl.pathname.match(/\/api\/universal-downloader(?:\/api)?(?:\/(.*))?$/) || [])[1] || ''
  const endpoint = segments.split('?')[0].replace(/\/+$/, '')

  if (endpoint === 'challenge') {
    return NextResponse.json(makeChallenge())
  }

  if (endpoint === 'download') {
    const url = req.nextUrl.searchParams.get('url') || ''
    const formatId = req.nextUrl.searchParams.get('format_id') || ''
    const token = req.nextUrl.searchParams.get('token')
    const filename = req.nextUrl.searchParams.get('filename') || 'video'
    const ext = req.nextUrl.searchParams.get('ext') || 'mp4'

    if (!verifyToken(token)) {
      return NextResponse.json({ error: 'Download token expired or invalid. Please retry.' }, { status: 403 })
    }
    if (!url || !formatId || url.length > MAX_URL_LENGTH) {
      return NextResponse.json({ error: 'Missing or invalid download parameters.' }, { status: 400 })
    }
    let parsed: URL
    try {
      parsed = new URL(url)
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error()
    } catch {
      return NextResponse.json({ error: 'Invalid video URL.' }, { status: 400 })
    }

    const bin = findYtDlpBinary()
    if (!bin) {
      return NextResponse.json(
        { error: 'Downloader backend is not provisioned on this deployment.' },
        { status: 503 }
      )
    }

    const safeName = `${sanitizeFilename(filename, 'video')}.${(ext || 'mp4').replace(/[^a-z0-9]/gi, '')}`

    const child = spawn(bin, [
      '-f', formatId,
      '-o', '-',
      '--no-playlist',
      '--no-warnings',
      '--ignore-config',
      '--no-part',
      '--no-progress',
      '--socket-timeout', '20',
      parsed.toString(),
    ])

    // Wait for the first output (or early failure) before committing to a
    // streaming response, so errors surface as JSON instead of a broken stream.
    const firstChunk = await new Promise<Buffer | null>((resolve) => {
      let settled = false
      const finish = (val: Buffer | null) => {
        if (settled) return
        settled = true
        resolve(val)
      }
      child.stdout.once('data', (d: Buffer) => finish(d))
      child.once('error', () => finish(null))
      child.once('close', (code) => {
        if (code !== 0) finish(null)
      })
      // Timeout: if nothing arrives within 20s, let the stream decide later.
      setTimeout(() => finish(Buffer.alloc(0)), 20_000).unref()
    })

    if (firstChunk === null) {
      child.kill('SIGKILL')
      return NextResponse.json(
        { error: 'Download failed — the site may be blocking server access or the format is unavailable.' },
        { status: 502 }
      )
    }

    // Convert the child's stdout into a web ReadableStream, seeding it with the
    // first chunk we already consumed.
    const stream = new Readable({
      read() {
        /* driven by push below */
      },
    })
    if (firstChunk.length > 0) stream.push(firstChunk)
    child.stdout.on('data', (d: Buffer) => stream.push(d))
    child.stdout.on('end', () => stream.push(null))
    child.on('close', (code) => {
      if (code !== 0 && code !== null) stream.destroy(new Error('download interrupted'))
      else stream.push(null)
    })

    return new NextResponse(Readable.toWeb(stream) as unknown as ReadableStream, {
      status: 200,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${safeName}"`,
        'Cache-Control': 'no-store',
      },
    })
  }

  return NextResponse.json({ error: 'not found' }, { status: 404 })
}

export async function POST(req: NextRequest) {
  const segments = (req.nextUrl.pathname.match(/\/api\/universal-downloader(?:\/api)?(?:\/(.*))?$/) || [])[1] || ''
  const endpoint = segments.split('?')[0].replace(/\/+$/, '')

  if (endpoint === 'redeem') {
    const body = (await req.json().catch(() => null)) as
      | { seed?: string; nonce?: string }
      | null
    const seed = body?.seed || ''
    const nonce = body?.nonce || ''
    if (!seed || !nonce) {
      return NextResponse.json({ error: 'Missing seed or nonce.' }, { status: 400 })
    }
    if (!verifyChallenge(seed)) {
      return NextResponse.json({ error: 'Challenge expired or invalid. Please retry.' }, { status: 403 })
    }
    if (!powOk(seed, nonce, POW_DIFFICULTY_BITS)) {
      return NextResponse.json({ error: 'Proof-of-work verification failed.' }, { status: 403 })
    }
    return NextResponse.json({ success: true, token: makeToken() })
  }

  if (endpoint === 'info') {
    const body = (await req.json().catch(() => null)) as
      | { url?: string; token?: string }
      | null
    const url = body?.url || ''
    const token = body?.token || ''
    if (!verifyToken(token)) {
      return NextResponse.json({ error: 'Access token expired or invalid. Please retry.' }, { status: 403 })
    }
    if (!url || url.length > MAX_URL_LENGTH) {
      return NextResponse.json({ error: 'Missing or invalid URL.' }, { status: 400 })
    }
    let parsed: URL
    try {
      parsed = new URL(url)
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error()
    } catch {
      return NextResponse.json({ error: 'Invalid video URL.' }, { status: 400 })
    }

    try {
      const json = await runYtDlpJson(['-J'], parsed.toString())
      return NextResponse.json(toVideoInfo(json, sanitizePlatform(parsed)))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not load this video.'
      return NextResponse.json({ error: message }, { status: 422 })
    }
  }

  return NextResponse.json({ error: 'not found' }, { status: 404 })
}
