'use client'

import { useEffect, useRef } from 'react'

declare global {
  interface Window {
    atOptions?: {
      key: string
      format: string
      height: number
      width: number
      params: Record<string, unknown>
    }
  }
}

interface AdConfig {
  key: string
  src: string
  width: number
  height: number
}

// 728x90 — desktop leaderboard
const DESKTOP: AdConfig = {
  key: '9d27e516e4f4c8c1c0d7195cb493742f',
  src: 'https://dcengg.org/22/9d27e516e4f4c8c1c0d7195cb493742f',
  width: 728,
  height: 90,
}

// TODO: Adsterra dashboard me ek 300x250 mobile banner banao aur
// yahan uska key + src paste karo (same format: https://dcengg.org/22/<KEY>)
const MOBILE: AdConfig = {
  key: '9d27e516e4f4c8c1c0d7195cb493742f',
  src: 'https://dcengg.org/22/9d27e516e4f4c8c1c0d7195cb493742f',
  width: 300,
  height: 250,
}

/**
 * Loads one Adsterra iframe ad into `ref`. `config` decides which
 * banner (desktop/mobile) renders; each placement gets its own
 * atOptions + script tag.
 */
function AdUnit({ config, minH }: { config: AdConfig; minH?: number }) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    window.atOptions = {
      key: config.key,
      format: 'iframe',
      height: config.height,
      width: config.width,
      params: {},
    }

    const script = document.createElement('script')
    script.src = config.src
    script.async = true
    script.setAttribute('data-cfasync', 'false')

    container.appendChild(script)

    return () => {
      container.innerHTML = ''
    }
  }, [config])

  return (
    <div
      ref={containerRef}
      className="flex w-full justify-center overflow-hidden"
      style={{ minHeight: minH ?? config.height }}
    />
  )
}

export default function AdsterraBanner() {
  return (
    <div className="w-full px-3 py-5">
      <p className="mb-1 text-center text-[10px] text-gray-400">
        Advertisement
      </p>

      {/* 300x250 — mobile */}
      <div className="mx-auto block w-full md:hidden" style={{ maxWidth: 300 }}>
        <AdUnit config={MOBILE} />
      </div>

      {/* 728x90 — desktop */}
      <div className="mx-auto hidden md:block" style={{ maxWidth: 728 }}>
        <AdUnit config={DESKTOP} />
      </div>
    </div>
  )
}
