/**
 * Stateless, signed session tokens shared across route handlers.
 *
 * /api/terabox/resolve stashes a Terabox share-page session (cookie +
 * referer) inside an HMAC-signed token, and /api/terabox/stream verifies +
 * decodes the same token when proxying the m3u8 / segments. Without this the
 * stream proxy can't forward the Terabox browserid cookie that the signed
 * m3u8 URL is bound to.
 *
 * WHY SIGNED TOKENS AND NOT A MAP: on Vercel serverless, `resolve` and
 * `stream` typically run on DIFFERENT lambda instances with no shared
 * memory, so an in-process Map silently loses every session and streaming
 * breaks. The token is self-contained (cookie + referer + expiry signed
 * with HMAC-SHA256), so any instance can verify it without shared state.
 * It is still tamper-proof and expires after 10 minutes, same as before.
 */

import { createHmac, timingSafeEqual } from 'crypto'

export interface TeraboxSession {
  cookie: string
  referer: string
  expiresAt: number
}

const SESSION_TTL_MS = 10 * 60 * 1000

// Secret used to sign session tokens. Set TERABOX_SESSION_SECRET in the
// Vercel environment for a stable secret across deployments/instances; the
// fallback keeps local dev working out of the box.
const SESSION_SECRET =
  process.env.TERABOX_SESSION_SECRET ||
  'creatortools-terabox-dev-secret-do-not-use-in-prod'

// --- base64url helpers (Node built-in base64url is fine here) -------------
function b64urlEncode(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url')
}

function b64urlDecode(input: string): string | null {
  try {
    return Buffer.from(input, 'base64url').toString('utf8')
  } catch {
    return null
  }
}

function sign(data: string): string {
  return createHmac('sha256', SESSION_SECRET).update(data).digest('base64url')
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

/**
 * Create a signed, self-contained session token for the given Terabox
 * share-page cookie + referer. Expires after 10 minutes.
 */
export function createSession(cookie: string, referer: string): string {
  const payload: TeraboxSession = {
    cookie,
    referer,
    expiresAt: Date.now() + SESSION_TTL_MS,
  }
  const body = b64urlEncode(JSON.stringify(payload))
  return `${body}.${sign(body)}`
}

/**
 * Verify and decode a session token. Returns null for tampered, malformed,
 * or expired tokens.
 */
export function getSession(token: string | null | undefined): TeraboxSession | null {
  if (!token) return null
  const dotIdx = token.lastIndexOf('.')
  if (dotIdx <= 0) return null

  const body = token.slice(0, dotIdx)
  const sig = token.slice(dotIdx + 1)
  if (!body || !sig) return null

  const expected = sign(body)
  if (!safeEqual(sig, expected)) return null

  const raw = b64urlDecode(body)
  if (!raw) return null

  try {
    const session = JSON.parse(raw) as TeraboxSession
    if (!session.cookie || !session.referer) return null
    if (Date.now() > session.expiresAt) return null
    return session
  } catch {
    return null
  }
}
