import { NextRequest, NextResponse } from 'next/server'
import { SESSION_COOKIE } from '@/lib/session'

/**
 * Assigns an anonymous session cookie (ct_sid) to every visitor.
 *
 * This enables per-user file privacy: uploaded PDFs are scoped to the
 * visitor's session id, so one user's files are never visible to another.
 *
 * The cookie is forwarded into the same request via NextResponse.next({
 * request }) so route handlers can read it immediately on first visit.
 */
export default function proxy(request: NextRequest) {
  const existing = request.cookies.get(SESSION_COOKIE)?.value
  if (existing) {
    return NextResponse.next()
  }

  const sessionId = crypto.randomUUID()

  // Make the new session id visible to the current request's route handlers
  request.cookies.set(SESSION_COOKIE, sessionId)
  const response = NextResponse.next({ request })

  response.cookies.set(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365, // 1 year
  })

  return response
}

export const config = {
  // Run on all pages and API routes, skip static assets
  matcher: [
    '/((?!_next/static|_next/image|.*\\.(?:png|svg|ico|css|js|webmanifest|txt|xml)$).*)',
  ],
}
