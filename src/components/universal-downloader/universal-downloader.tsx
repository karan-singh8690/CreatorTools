'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Film,
  Globe,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useAppStore } from '@/store/app-store'

interface DownloadFormat {
  format_id: string
  ext: string
  height?: number | null
  fps?: number | null
  filesize?: number | null
  format_note?: string
}

interface VideoInfo {
  platform: string
  title: string
  uploader: string
  duration?: number | null
  thumbnail?: string | null
  formats: DownloadFormat[]
}

interface Challenge {
  seed: string
  difficulty: number
}

const downloaderOrigin =
  process.env.NEXT_PUBLIC_UNIVERSAL_DOWNLOADER_URL?.replace(/\/+$/, '')
const downloaderApiBase = downloaderOrigin
  ? `${downloaderOrigin}/api`
  : '/api/universal-downloader'
const downloaderEndpoint = (path: string) => `${downloaderApiBase}/${path}`

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}

function hasLeadingZeroBits(bytes: Uint8Array, difficulty: number): boolean {
  const wholeBytes = Math.floor(difficulty / 8)
  const remainingBits = difficulty % 8

  for (let index = 0; index < wholeBytes; index++) {
    if (bytes[index] !== 0) return false
  }
  return (
    remainingBits === 0 ||
    (bytes[wholeBytes] >> (8 - remainingBits)) === 0
  )
}

async function solveChallenge(
  seed: string,
  difficulty: number,
  onProgress: (attempts: number) => void
): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure browser verification is not available in this browser.')
  }

  const encoder = new TextEncoder()
  for (let nonce = 0; ; nonce++) {
    const digest = await crypto.subtle.digest(
      'SHA-256',
      encoder.encode(`${seed}${nonce}`)
    )
    if (hasLeadingZeroBits(new Uint8Array(digest), difficulty)) {
      return String(nonce)
    }

    if (nonce > 0 && nonce % 4096 === 0) {
      onProgress(nonce)
      await new Promise<void>((resolve) => setTimeout(resolve, 0))
    }
  }
}

async function getAccessToken(
  onProgress: (attempts: number) => void
): Promise<string> {
  const challengeResponse = await fetch(downloaderEndpoint('challenge'))
  const challengeData = (await challengeResponse.json()) as
    | Challenge
    | { error: string }
  if (!challengeResponse.ok || !('seed' in challengeData)) {
    throw new Error(
      'error' in challengeData
        ? challengeData.error
        : 'Could not start browser verification.'
    )
  }

  const nonce = await solveChallenge(
    challengeData.seed,
    challengeData.difficulty,
    onProgress
  )
  const redeemResponse = await fetch(downloaderEndpoint('redeem'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ seed: challengeData.seed, nonce }),
  })
  const redeemData = (await redeemResponse.json()) as
    | { success: true; token: string }
    | { error: string }
  if (!redeemResponse.ok || !('token' in redeemData)) {
    throw new Error(
      'error' in redeemData
        ? redeemData.error
        : 'Browser verification failed.'
    )
  }
  return redeemData.token
}

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes < 0) return 'Size unavailable'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let unitIndex = 0
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex++
  }
  return `${value.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`
}

function formatDuration(seconds?: number | null): string | null {
  if (!seconds || !Number.isFinite(seconds)) return null
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = Math.floor(seconds % 60)
  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`
}

function formatLabel(format: DownloadFormat): string {
  const resolution = format.height ? `${format.height}p` : format.format_note
  const size = formatBytes(format.filesize)
  return [resolution, format.ext.toUpperCase(), size].filter(Boolean).join(' · ')
}

export function UniversalDownloader() {
  const { setCurrentView } = useAppStore()
  const [url, setUrl] = useState('')
  const [info, setInfo] = useState<VideoInfo | null>(null)
  const [selectedFormat, setSelectedFormat] = useState('')
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [progressText, setProgressText] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setInfo(null)
    setSelectedFormat('')
    setToken('')

    let parsedUrl: URL
    try {
      parsedUrl = new URL(url.trim())
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        throw new Error('Enter a valid HTTP or HTTPS video URL.')
      }
    } catch (cause) {
      setError(errorMessage(cause, 'Enter a valid video URL.'))
      return
    }

    setLoading(true)
    setProgressText('Preparing browser verification…')
    try {
      const accessToken = await getAccessToken((attempts) => {
        setProgressText(
          `Verifying browser… ${attempts.toLocaleString()} attempts`
        )
      })
      setToken(accessToken)
      setProgressText('Loading video details…')

      const response = await fetch(downloaderEndpoint('info'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: parsedUrl.toString(), token: accessToken }),
      })
      const data = (await response.json()) as VideoInfo | { error: string }
      if (!response.ok || !('formats' in data)) {
        throw new Error(
          'error' in data ? data.error : 'Could not load video details.'
        )
      }
      setInfo(data)
      setSelectedFormat(data.formats[0]?.format_id ?? '')
      if (data.formats.length === 0) {
        setNotice('No downloadable formats were found for this video.')
      }
    } catch (cause) {
      setError(errorMessage(cause, 'Could not load this video. Please try again.'))
    } finally {
      setLoading(false)
      setProgressText('')
    }
  }

  const handleDownload = async () => {
    if (!info || !selectedFormat) return
    setError('')
    setNotice('')
    setDownloading(true)
    try {
      let accessToken = token
      const expiresAt = Number(accessToken.split(':', 1)[0]) * 1000
      if (
        !accessToken ||
        !Number.isFinite(expiresAt) ||
        expiresAt <= Date.now() + 30_000
      ) {
        setProgressText('Refreshing browser verification…')
        accessToken = await getAccessToken(() => {
          setProgressText('Verifying browser…')
        })
        setToken(accessToken)
      }

      const params = new URLSearchParams({
        url: url.trim(),
        format_id: selectedFormat,
        token: accessToken,
        filename: info?.title || 'video',
        ext:
          info?.formats.find((f) => f.format_id === selectedFormat)?.ext ||
          'mp4',
      })
      const anchor = document.createElement('a')
      anchor.href = `${downloaderEndpoint('download')}?${params.toString()}`
      anchor.style.display = 'none'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      setNotice('Your download is starting. Check your browser downloads.')
    } catch (cause) {
      setError(errorMessage(cause, 'Could not start the download. Please retry.'))
    } finally {
      setDownloading(false)
      setProgressText('')
    }
  }

  const handleClear = () => {
    setUrl('')
    setInfo(null)
    setSelectedFormat('')
    setToken('')
    setError('')
    setNotice('')
  }

  return (
    <div className="h-full flex flex-col bg-slate-50 dark:bg-gray-950">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900 md:px-6 md:py-4">
        <div>
          <h1 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-gray-100 md:text-lg">
            <Download className="h-5 w-5 text-blue-600" />
            Universal Video Downloader
          </h1>
          <p className="text-xs text-slate-500 dark:text-gray-400">
            Videos from 1,700+ supported sites
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCurrentView('home')}
          className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-gray-800 dark:hover:text-white"
          aria-label="Close tool"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-10">
        <div className="mx-auto max-w-3xl space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 md:p-8">
            <div className="mb-6 flex items-start gap-3">
              <div className="rounded-xl bg-blue-50 p-3 dark:bg-blue-950/40">
                <Globe className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-gray-100">
                  Paste a video link
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-gray-400">
                  Choose a format and download videos from sites supported by yt-dlp.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <label htmlFor="universal-video-url" className="sr-only">
                Video URL
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="universal-video-url"
                  type="url"
                  required
                  value={url}
                  disabled={loading || downloading}
                  onChange={(event) => {
                    setUrl(event.target.value)
                    setInfo(null)
                    setSelectedFormat('')
                    setToken('')
                    setError('')
                    setNotice('')
                  }}
                  placeholder="https://…"
                  autoComplete="url"
                  spellCheck={false}
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                />
                <button
                  type="submit"
                  disabled={loading || downloading}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Film className="h-4 w-4" />
                  )}
                  {loading ? 'Checking link…' : 'Get video'}
                </button>
              </div>
            </form>

            {progressText && (
              <p className="mt-4 flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300" role="status">
                <Loader2 className="h-4 w-4 animate-spin" />
                {progressText}
              </p>
            )}

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300" role="status">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}
          </section>

          {info && (
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="flex flex-col sm:flex-row">
                {info.thumbnail && (
                  <img
                    src={info.thumbnail}
                    alt=""
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="aspect-video w-full object-cover sm:w-56"
                  />
                )}
                <div className="min-w-0 flex-1 p-5">
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-blue-600">
                    {info.platform}
                    {info.uploader ? ` · ${info.uploader}` : ''}
                    {info.duration ? ` · ${formatDuration(info.duration)}` : ''}
                  </p>
                  <h2 className="line-clamp-2 text-base font-semibold text-slate-900 dark:text-gray-100">
                    {info.title}
                  </h2>
                  <button
                    type="button"
                    onClick={handleClear}
                    className="mt-3 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-gray-200"
                  >
                    Use another link
                  </button>
                </div>
              </div>

              {info.formats.length > 0 && (
                <div className="border-t border-slate-200 p-5 dark:border-gray-800 md:p-6">
                  <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-gray-100">
                    Select quality / format
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {info.formats.map((format) => (
                      <button
                        key={format.format_id}
                        type="button"
                        aria-pressed={selectedFormat === format.format_id}
                        onClick={() => setSelectedFormat(format.format_id)}
                        className={`rounded-lg border px-4 py-3 text-left text-sm transition ${
                          selectedFormat === format.format_id
                            ? 'border-blue-500 bg-blue-50 text-blue-800 ring-1 ring-blue-500 dark:bg-blue-950/40 dark:text-blue-200'
                            : 'border-slate-200 text-slate-700 hover:border-blue-300 dark:border-gray-700 dark:text-gray-200 dark:hover:border-blue-700'
                        }`}
                      >
                        {formatLabel(format)}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={!selectedFormat || downloading}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                  >
                    {downloading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    {downloading ? 'Preparing download…' : 'Download video'}
                  </button>
                </div>
              )}
            </section>
          )}

          <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-slate-500 dark:text-gray-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            Only download content you own or are authorized to use. Availability
            depends on each site and its access rules; private or restricted
            content may not be available.
          </p>
        </div>
      </main>
    </div>
  )
}
