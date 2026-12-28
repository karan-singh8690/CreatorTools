'use client'

/**
 * Terabox Player — "view only" streaming tool.
 *
 * - NO Terabox developer API is called from the browser.
 * - NO link/video storage anywhere (no DB, no Prisma). The share URL is sent
 *   to our own stateless /api/terabox/resolve endpoint, which fetches the
 *   public Terabox share page server-side (like a browser), derives a
 *   short-lived HLS stream URL, and returns it. Nothing is persisted.
 * - The returned .m3u8 is played with hls.js inside a plain <video> element.
 *
 * Adapted from a standalone page into a CreatorTools view component.
 */
import { useState, useCallback, useRef, useEffect } from 'react'
import Hls from 'hls.js'
import {
  X,
  Play,
  Loader2,
  AlertTriangle,
  Clock,
  Video,
} from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import AdsterraSmartlink from '@/components/ads/adsterra-smartlink'
import AdsterraContainerBanner from '@/components/ads/adsterra-container-banner'

const VIDEO_POSTER =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQwIiBoZWlnaHQ9IjM2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjVmNWY1Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOCIgZmlsbD0iIzk5OTk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkNsaWNrIFBsYXkgVmlkZW8gdG8gc3RhcnQgc3RyZWFtaW5nPC90ZXh0Pjwvc3ZnPg=='

const TERABOX_HOST_RE =
  /terabox|1024tera|mirrobox|nephobox|teraboxapp|freeterabox|4funbox|momerybox|tibibox/i

function isValidTeraboxUrl(raw: string): boolean {
  if (!raw) return false
  let u = raw.trim()
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u
  try {
    const parsed = new URL(u)
    if (TERABOX_HOST_RE.test(parsed.hostname)) return true
    return /\/s\/|surl=|\/wap\/share\//i.test(parsed.pathname + parsed.search)
  } catch {
    return TERABOX_HOST_RE.test(u)
  }
}

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}

function formatDuration(seconds?: number): string {
  if (!seconds || isNaN(seconds)) return ''
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  if (h > 0)
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

interface QualityOption {
  label: string
  type: string
}

interface ResolveResult {
  ok: boolean
  videoUrl?: string
  sessionToken?: string
  poster?: string
  title?: string
  size?: number
  duration?: number
  preview?: boolean
  previewDuration?: number
  qualities?: QualityOption[]
  currentQuality?: string
  host?: string
  cached?: boolean
  error?: string
}

export function TeraboxPlayer() {
  const { setCurrentView } = useAppStore()
  const [inputUrl, setInputUrl] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [resolving, setResolving] = useState(false)
  const [result, setResult] = useState<ResolveResult | null>(null)
  const [playerReady, setPlayerReady] = useState(false)
  const [hlsError, setHlsError] = useState('')
  const [switchingQuality, setSwitchingQuality] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  const attachHls = useCallback((m3u8Url: string) => {
    const video = videoRef.current
    if (!video) return
    setHlsError('')
    setPlayerReady(false)

    const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent)
    if (isSafari && video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = m3u8Url
      setPlayerReady(true)
      setResolving(false)
      return
    }

    if (!Hls.isSupported()) {
      setHlsError('This browser cannot play HLS video. Try Chrome, Edge, or Firefox.')
      setResolving(false)
      return
    }

    if ((video as unknown as { _hls?: Hls })._hls) {
      ;(video as unknown as { _hls: Hls })._hls.destroy()
      ;(video as unknown as { _hls?: Hls })._hls = undefined
    }
    const hls = new Hls({ enableWorker: true, lowLatencyMode: false })
    ;(video as unknown as { _hls: Hls })._hls = hls
    hls.loadSource(m3u8Url)
    hls.attachMedia(video)
    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      setPlayerReady(true)
      setResolving(false)
      void video.play().catch(() => {
        /* autoplay may be blocked until user interaction */
      })
    })
    hls.on(Hls.Events.ERROR, (_evt: unknown, data: { fatal: boolean; details: string }) => {
      if (data.fatal) {
        setHlsError(
          `Playback error: ${data.details}. The stream may have expired — click Play again.`
        )
        setResolving(false)
      }
    })
  }, [])

  useEffect(() => {
    return () => {
      const v = videoRef.current
      if (v && (v as unknown as { _hls?: Hls })._hls) {
        ;(v as unknown as { _hls: Hls })._hls.destroy()
      }
    }
  }, [])

  const buildProxyUrl = useCallback((data: ResolveResult) => {
    return `/api/terabox/stream?u=${encodeURIComponent(
      data.videoUrl!
    )}${data.sessionToken ? `&t=${encodeURIComponent(data.sessionToken)}` : ''}`
  }, [])

  const handlePlay = useCallback(async () => {
    const url = inputUrl.trim()
    if (!url) {
      setError('Please enter a Terabox URL')
      setResult(null)
      return
    }
    if (!isValidTeraboxUrl(url)) {
      setError(
        'Please enter a valid Terabox URL (e.g. https://1024terabox.com/s/...)'
      )
      setResult(null)
      return
    }
    setError('')
    setResult(null)
    setPlayerReady(false)
    setHlsError('')
    setLoading(true)
    setResolving(true)

    try {
      const res = await fetch(
        `/api/terabox/resolve?url=${encodeURIComponent(url)}`
      )
      const data: ResolveResult = await res.json()
      if (!data.ok || !data.videoUrl) {
        setError(data.error || 'Failed to resolve Terabox video.')
        setResolving(false)
        return
      }
      setResult(data)
      const proxiedM3u8 = buildProxyUrl(data)
      setTimeout(() => {
        attachHls(proxiedM3u8)
      }, 50)
    } catch {
      setError('Network error while resolving the video. Please try again.')
      setResolving(false)
    } finally {
      setLoading(false)
    }
  }, [inputUrl, attachHls, buildProxyUrl])

  const handleQualityChange = useCallback(
    async (quality: string) => {
      if (!inputUrl || switchingQuality) return
      if (quality === result?.currentQuality) return
      const video = videoRef.current
      const currentTime = video?.currentTime || 0
      const wasPaused = video?.paused ?? true

      setSwitchingQuality(true)
      setHlsError('')
      try {
        const res = await fetch(
          `/api/terabox/resolve?url=${encodeURIComponent(
            inputUrl
          )}&quality=${encodeURIComponent(quality)}`
        )
        const data: ResolveResult = await res.json()
        if (!data.ok || !data.videoUrl) {
          setHlsError(data.error || `Could not switch to ${quality}.`)
          return
        }
        setResult(data)
        const proxiedM3u8 = buildProxyUrl(data)
        setTimeout(() => {
          attachHls(proxiedM3u8)
          const v = videoRef.current
          if (v) {
            const onLoaded = () => {
              v.currentTime = currentTime
              if (!wasPaused) v.play().catch(() => {})
              v.removeEventListener('loadedmetadata', onLoaded)
            }
            v.addEventListener('loadedmetadata', onLoaded)
          }
        }, 50)
      } catch {
        setHlsError('Network error while switching quality.')
      } finally {
        setSwitchingQuality(false)
      }
    },
    [inputUrl, result?.currentQuality, switchingQuality, attachHls, buildProxyUrl]
  )

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setInputUrl(e.target.value)
      if (error) setError('')
    },
    [error]
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') void handlePlay()
    },
    [handlePlay]
  )

  const posterSrc = result?.poster || VIDEO_POSTER
  const showPlayer = Boolean(result?.videoUrl)

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header (matches CreatorTools tool layout) */}
      <div className="flex items-center justify-between px-4 md:px-6 py-3 md:py-4 border-b border-border bg-background shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Play className="w-4.5 h-4.5 text-primary" />
          </div>
          <div>
            <h1 className="text-base md:text-lg font-semibold text-foreground">Terabox Player</h1>
            <p className="text-xs text-muted-foreground">Stream Terabox videos instantly without ads</p>
          </div>
        </div>
        <button
          onClick={() => setCurrentView('home')}
          className="p-2 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Close tool"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable player area */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-3xl mx-auto px-4 md:px-6 py-6 space-y-6">
          {/* Link input */}
          <div className="rounded-2xl border border-border bg-card p-4 md:p-6">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="url"
                id="teraboxUrl"
                placeholder="Paste your Terabox link here... (e.g., https://1024terabox.com/s/1abc123def)"
                className="flex-1 px-4 py-3 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:outline-none focus:ring-2 focus:ring-ring/30 focus:border-primary"
                value={inputUrl}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                autoComplete="off"
                spellCheck={false}
              />
              <button
                id="playBtn"
                onClick={handlePlay}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-semibold shadow-sm hover:bg-primary/90 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100 transition-all shrink-0"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                {loading ? 'Resolving...' : 'Play Video'}
              </button>
            </div>

            {resolving && (
              <div className="mt-3 flex items-center gap-2.5 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Resolving video stream...</span>
              </div>
            )}

            {error && (
              <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-400">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                <span className="whitespace-pre-line break-words">{error}</span>
              </div>
            )}

            {hlsError && (
              <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-400">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                <span className="whitespace-pre-line break-words">{hlsError}</span>
              </div>
            )}
          </div>

          {/* Video area */}
          <div className="rounded-2xl border border-border bg-card p-4 md:p-6">
            <div className="space-y-4">
              {showPlayer ? (
                <video
                  ref={videoRef}
                  id="videoPlayer"
                  className="w-full aspect-video rounded-xl bg-black"
                  controls
                  playsInline
                  poster={posterSrc}
                  preload="metadata"
                />
              ) : (
                <div
                  className="w-full rounded-xl bg-black bg-center bg-no-repeat bg-cover"
                  style={{
                    height: 'min(70vh, 540px)',
                    minHeight: '320px',
                    backgroundImage: `url("${VIDEO_POSTER}")`,
                  }}
                  role="img"
                  aria-label="Click Play Video to start streaming"
                />
              )}
              <div id="videoInfo" className="text-center px-2 pb-1">
                <h3 id="videoTitle" className="text-base font-semibold text-foreground">
                  {result ? 'Now Playing' : 'Ready to play'}
                </h3>
                <p id="videoDescription" className="text-sm text-muted-foreground mt-0.5">
                  {result ? (
                    <>
                      {result.size ? `${formatBytes(result.size)}` : ''}
                      {result.duration
                        ? `${result.size ? ' · ' : ''}${formatDuration(result.duration)}`
                        : ''}
                      {result.host ? ` · via ${result.host}` : ''}
                    </>
                  ) : (
                    'Enter a Terabox URL above to start streaming'
                  )}
                </p>
                {result?.preview && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm text-amber-600 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-400">
                    <Clock className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>
                      Showing a {formatDuration(result.previewDuration)} preview
                      of a {formatDuration(result.duration)} video.
                    </span>
                  </div>
                )}
                {result?.qualities && result.qualities.length > 0 && (
                  <div className="mt-3 flex items-center justify-center flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Video className="w-3.5 h-3.5" />
                      Quality:
                    </span>
                    {result.qualities.map((q) => {
                      const isActive = q.label === result.currentQuality
                      return (
                        <button
                          key={q.label}
                          onClick={() => handleQualityChange(q.label)}
                          disabled={switchingQuality || isActive}
                          className={
                            'px-3.5 py-1.5 rounded-lg text-sm font-medium border transition-all ' +
                            (isActive
                              ? 'bg-primary text-primary-foreground border-primary/60 cursor-default'
                              : 'bg-background text-foreground border-border hover:border-primary/40 hover:bg-accent') +
                            (switchingQuality && !isActive ? ' opacity-50 cursor-default' : '')
                          }
                        >
                          {switchingQuality && !isActive && (
                            <Loader2 className="w-3 h-3 inline animate-spin mr-1" />
                          )}
                          {q.label}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Adsterra Smartlink */}
          <AdsterraSmartlink
            variant="card"
            title="Watch More — Movies & Web Series in HD"
            subtitle="Thousands of free HD videos, updated daily. No sign-up required."
            cta="Explore Free"
          />

          {/* Adsterra Container Banner */}
          <AdsterraContainerBanner minHeight={250} />

          {/* Disclaimer footer */}
          <div className="text-center space-y-2 pb-4">
            <p className="text-xs text-muted-foreground">
              &copy; 2024 Terabox Player - For educational purposes only
            </p>
            <p className="text-[11px] leading-relaxed text-muted-foreground/80 max-w-2xl mx-auto">
              This tool only displays videos by reading the public Terabox share
              page server-side. It does not call any Terabox developer API, does
              not store links or videos, and does not host any content. Stream
              URLs are short-lived and held only in memory. Please respect
              content creators and copyright laws.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}