import { NextRequest } from 'next/server'

/**
 * Anonymous visitor session for file privacy isolation.
 *
 * Every browser visitor gets a unique `ct_sid` cookie (assigned by
 * src/middleware.ts). All file-related API operations are scoped to this
 * session id, so User A never sees User B's uploaded PDFs.
 */
export const SESSION_COOKIE = 'ct_sid'

/** Fallback shared id for non-browser clients (curl, scripts, etc.). */
export const ANONYMOUS_FALLBACK = 'anonymous'

/**
 * Read the visitor's session id from the incoming request.
 * The middleware guarantees the cookie exists for browser traffic;
 * non-browser clients fall back to the shared anonymous id.
 */
export function getSessionId(request: NextRequest): string {
  return request.cookies.get(SESSION_COOKIE)?.value || ANONYMOUS_FALLBACK
}
