'use client'

/**
 * Adsterra container banner (script writes into a div by id).
 *
 * Adsterra's container-based formats (native banner, social bar, etc.)
 * need two things on the page:
 *   1. <div id="container-<KEY>"></div> — where the ad renders
 *   2. <script src="https://.../<path>/<KEY>"> — the loader
 *
 * The script is injected on mount; on unmount it is removed so a fresh
 * mount (e.g. switching SPA views) re-runs the loader cleanly.
 * 
 * `scriptSrc` + `containerId` props se multiple units support hote hain
 * (default = homepage wala /21/ unit; SEO pages /14/ native banner ke
 * liye AdsterraNativeBanner wrapper dekho).
 */

import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

const DEFAULT_SCRIPT_SRC =
  'https://dcengg.org/21/81935eec8be2002c1da02de22c4d78e1'
const DEFAULT_CONTAINER_ID = 'container-81935eec8be2002c1da02de22c4d78e1'

interface AdsterraContainerBannerProps {
  /** Loader script URL — default: homepage /21/ unit */
  scriptSrc?: string
  /** Container div id the script fills — must match the script's key */
  containerId?: string
  /** Extra classes for the outer wrapper */
  className?: string
  /** Minimum height to avoid layout shift while the ad loads */
  minHeight?: number
}

export default function AdsterraContainerBanner({
  scriptSrc = DEFAULT_SCRIPT_SRC,
  containerId = DEFAULT_CONTAINER_ID,
  className,
  minHeight,
}: AdsterraContainerBannerProps) {
  const loadedRef = useRef(false)

  useEffect(() => {
    // Guard against re-injecting the loader for the same mount
    if (loadedRef.current) return
    loadedRef.current = true

    const script = document.createElement('script')
    script.src = scriptSrc
    script.async = true
    script.setAttribute('data-cfasync', 'false')
    document.body.appendChild(script)

    return () => {
      script.remove()
      const container = document.getElementById(containerId)
      if (container) container.innerHTML = ''
      loadedRef.current = false
    }
  }, [scriptSrc, containerId])

  return (
    <div className={cn('w-full px-3 py-5', className)}>
      <p className="mb-1 text-center text-[10px] text-gray-400">Advertisement</p>
      <div
        id={containerId}
        className="mx-auto flex w-full justify-center overflow-hidden"
        style={minHeight ? { minHeight } : undefined}
      />
    </div>
  )
}