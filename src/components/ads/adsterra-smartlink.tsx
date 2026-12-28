'use client'

/**
 * Adsterra Smartlink — direct link monetization unit.
 *
 * A Smartlink is a plain URL: every click is routed by Adsterra's
 * smart algorithms to the best-converting landing page for that
 * visitor. Unlike the iframe banner, it needs no script — just an
 * anchor tag, so it works anywhere (homepage, tool pages, posts).
 *
 * To use a different Smartlink (or category), create it in the
 * Adsterra dashboard (Direct Links -> Smartlink) and replace
 * SMARTLINK_URL below.
 */

import { Play, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export const SMARTLINK_URL =
  'https://asiafilm.org/4/eae4a17bfcd6f157b83b3d4763d020d9'

interface AdsterraSmartlinkProps {
  /**
   * banner — full-width gradient CTA, stands out between sections
   *           (used on the home page).
   * card   — bordered card that matches the tool-page layout
   *           (used inside the Terabox player etc.).
   */
  variant?: 'banner' | 'card'
  title?: string
  subtitle?: string
  cta?: string
  className?: string
}

export default function AdsterraSmartlink({
  variant = 'banner',
  title = 'Watch Movies & Web Series Online',
  subtitle = 'Stream unlimited HD entertainment — free, instant & no sign-up needed.',
  cta = 'Watch Now',
  className,
}: AdsterraSmartlinkProps) {
  return (
    <a
      href={SMARTLINK_URL}
      target="_blank"
      rel="noopener noreferrer sponsored"
      aria-label={`${title} — sponsored link (opens in a new tab)`}
      className={cn(
        'group block focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl transition-transform active:scale-[0.99]',
        className
      )}
    >
      {variant === 'banner' ? (
        /* ─── Gradient banner — home page ─────────────────────────────── */
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-rose-600 shadow-sm group-hover:shadow-md transition-shadow">
          {/* Decorative shapes */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute -top-16 -right-10 w-48 h-48 bg-white/[0.08] rounded-full" />
            <div className="absolute -bottom-14 -left-8 w-36 h-36 bg-white/[0.06] rounded-full" />
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 px-5 sm:px-8 py-5 sm:py-6">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/15 ring-1 ring-white/25 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Play className="w-5 h-5 sm:w-6 sm:h-6 text-white fill-white" />
            </div>

            <div className="flex-1 min-w-0">
              <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-white/70 mb-0.5">
                Sponsored
              </span>
              <h3 className="text-sm sm:text-lg font-bold text-white leading-snug">
                {title}
              </h3>
              <p className="text-xs sm:text-sm text-white/80 mt-0.5 leading-relaxed">
                {subtitle}
              </p>
            </div>

            <span className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-white text-sm font-semibold text-fuchsia-700 shadow-sm group-hover:gap-2.5 transition-all shrink-0 self-start sm:self-center">
              {cta}
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </div>
      ) : (
        /* ─── Bordered card — tool pages (Terabox etc.) ────────────────── */
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 group-hover:border-primary/40 group-hover:shadow-md transition-all">
          <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            Sponsored
          </span>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-rose-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Play className="w-5 h-5 text-white fill-white" />
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="text-sm sm:text-base font-semibold text-foreground leading-snug">
                {title}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 leading-relaxed">
                {subtitle}
              </p>
            </div>

            <span className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold shadow-sm group-hover:gap-2.5 transition-all shrink-0 self-start sm:self-center">
              {cta}
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </div>
      )}
    </a>
  )
}