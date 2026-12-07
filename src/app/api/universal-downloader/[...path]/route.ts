import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const RESPONSE_HEADERS = [
  'accept-ranges',
  'cache-control',
  'content-disposition',
  'content-length',
  'content-range',
  'content-type',
  'x-content-type-options',
]

async function proxyRequest(request: NextRequest) {
  try {
    const serviceUrl =
      process.env.UNIVERSAL_DOWNLOADER_URL || 'http://127.0.0.1:8766'
    const upstreamUrl = new URL(serviceUrl)
    upstreamUrl.pathname = request.nextUrl.pathname.replace(
      /^\/api\/universal-downloader/,
      '/api'
    )
    upstreamUrl.search = request.nextUrl.search

    const headers = new Headers()
    for (const name of ['accept', 'content-type', 'range']) {
      const value = request.headers.get(name)
      if (value) headers.set(name, value)
    }

    const upstream = await fetch(upstreamUrl, {
      method: request.method,
      headers,
      body: request.method === 'POST' ? await request.text() : undefined,
      cache: 'no-store',
    })
    const responseHeaders = new Headers()
    for (const name of RESPONSE_HEADERS) {
      const value = upstream.headers.get(name)
      if (value) responseHeaders.set(name, value)
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    })
  } catch (error) {
    console.error('Universal downloader backend request failed:', error)
    return NextResponse.json(
      { error: 'Universal downloader service is unavailable. Please try again later.' },
      { status: 503 }
    )
  }
}

export const GET = proxyRequest
export const POST = proxyRequest
