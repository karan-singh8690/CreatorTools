'use client'
 
/**
 * Adsterra Native Banner (/14/ format) — SEO landing pages ke liye.
 *
 * Native banner dashboard code:
 *   <script src="https://dcengg.org/14/<KEY>"></script>
 *   <div id="container-<KEY>"></div>
 *
 * Script container div mein native ad cards inject karta hai. Wrapper
 * hai AdsterraContainerBanner ka — bas /14/ unit preset ke saath.
 */
 
import AdsterraContainerBanner from './adsterra-container-banner'
 
const SCRIPT_SRC = 'https://dcengg.org/14/b0b22a18dfb6a1ebfcfe10d7f0183f11'
const CONTAINER_ID = 'container-b0b22a18dfb6a1ebfcfe10d7f0183f11'
 
interface AdsterraNativeBannerProps {
  /** Extra classes for the outer wrapper */
  className?: string
  /** Minimum height to avoid layout shift while the ad loads */
  minHeight?: number
}
 
export default function AdsterraNativeBanner({
  className,
  minHeight,
}: AdsterraNativeBannerProps) {
  return (
    <AdsterraContainerBanner
      scriptSrc={SCRIPT_SRC}
      containerId={CONTAINER_ID}
      className={className}
      minHeight={minHeight}
    />
  )
}