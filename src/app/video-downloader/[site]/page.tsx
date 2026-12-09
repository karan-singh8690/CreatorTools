import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SITE_URL } from '@/lib/seo-config'
import {
  downloaderSites,
  getDownloaderSiteBySlug,
  toToolSEO,
} from '@/lib/downloader-sites'
import { ToolLandingPage } from '@/components/seo/tool-landing-page'

// Static paths for every supported-site landing page
export function generateStaticParams() {
  return downloaderSites.map((site) => ({ site: site.slug }))
}

// Per-site metadata: unique title/description/canonical/OG
export function generateMetadata({
  params,
}: {
  params: Promise<{ site: string }>
}): Promise<Metadata> {
  return params.then(({ site: slug }) => {
    const site = getDownloaderSiteBySlug(slug)

    if (!site) {
      return { title: 'Site Not Found' }
    }

    const tool = toToolSEO(site)

    return {
      title: tool.metaTitle,
      description: tool.metaDescription,
      keywords: tool.keywords,
      openGraph: {
        title: tool.metaTitle,
        description: tool.metaDescription,
        url: `${SITE_URL}/video-downloader/${site.slug}`,
        siteName: 'CreatorTools',
        type: 'website',
        locale: 'en_US',
        images: [
          {
            url: '/og-image.png',
            width: 1200,
            height: 630,
            alt: tool.h1,
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title: tool.metaTitle,
        description: tool.metaDescription,
        images: ['/og-image.png'],
      },
      alternates: {
        canonical: `${SITE_URL}/video-downloader/${site.slug}`,
      },
    }
  })
}

// Server component that renders the landing page via the shared renderer
export default async function DownloaderSitePage({
  params,
}: {
  params: Promise<{ site: string }>
}) {
  const { site: slug } = await params
  const site = getDownloaderSiteBySlug(slug)

  if (!site) {
    notFound()
  }

  return <ToolLandingPage tool={toToolSEO(site)} />
}
