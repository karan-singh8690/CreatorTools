'use client'

/**
 * Adsterra container banner (script writes into a div by id).
 *
 * Adsterra's container-based formats (native banner, interstitial, etc.)
 * need two things on the page:
 *   1. <div id="container-<KEY>"></div> — where the ad renders
 *   2. <script src="https://.../21/<KEY>"> — the loader
 *
 * The script is injected on mount; on unmount it is removed so a fresh
 * mount (e.g. switching SPA views) re-runs the loader cleanly.
 */

import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

const SCRIPT_SRC = 'https://dcengg.org/21/81935eec8be2002c1da02de22c4d78e1'
const CONTAINER_ID = 'container-81935eec8be2002c1da02de22c4d78e1'

interface AdsterraContainerBannerProps {
  /** Extra classes for the outer wrapper */
  className?: string
  /** Minimum height to avoid layout shift while the ad loads */
  minHeight?: number
}

export default function AdsterraContainerBanner({
  className,
  minHeight,
}: AdsterraContainerBannerProps) {
  const loadedRef = useRef(false)

  useEffect(() => {
    // Guard against React StrictMode double-mount re-injecting the loader
    if (loadedRef.current) return
    loadedRef.current = true

    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    script.setAttribute('data-cfasync', 'false')
    document.body.appendChild(script)

    return () => {
      script.remove()
      const container = document.getElementById(CONTAINER_ID)
      if (container) container.innerHTML = ''
      loadedRef.current = false
    }
  }, [])

  return (
    <div className={cn('w-full px-3 py-5', className)}>
      <p className="mb-1 text-center text-[10px] text-gray-400">Advertisement</p>
      <div
        id={CONTAINER_ID}
        className="mx-auto flex w-full justify-center overflow-hidden"
        style={minHeight ? { minHeight } : undefined}
      />
    </div>
  )
}