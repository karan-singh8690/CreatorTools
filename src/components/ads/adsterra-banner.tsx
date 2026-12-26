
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

export default function AdsterraBanner() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // Adsterra banner settings
    window.atOptions = {
      key: '9d27e516e4f4c8c1c0d7195cb493742f',
      format: 'iframe',
      height: 90,
      width: 728,
      params: {},
    }

    // Load the Adsterra script once in this placement
    const script = document.createElement('script')
    script.src =
      'https://dcengg.org/22/9d27e516e4f4c8c1c0d7195cb493742f'
    script.async = true
    script.setAttribute('data-cfasync', 'false')

    container.appendChild(script)

    return () => {
      container.innerHTML = ''
    }
  }, [])

  return (
    <div className="hidden md:block w-full px-3 py-5">
      <div className="mx-auto max-w-[728px]">
        <p className="mb-1 text-center text-[10px] text-gray-400">
          Advertisement
        </p>

        <div
          ref={containerRef}
          className="flex min-h-[90px] w-full justify-center overflow-hidden"
        />
      </div>
    </div>
  )
}
