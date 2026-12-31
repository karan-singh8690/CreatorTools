import { Metadata } from 'next'
import Link from 'next/link'
import { SITE_URL, SITE_NAME } from '@/lib/seo-config'
import {
  downloaderSites,
  CATEGORY_LABELS,
  type DownloaderCategory,
} from '@/lib/downloader-sites'
import AdsterraBanner from '@/components/ads/adsterra-banner'
import AdsterraSmartlink from '@/components/ads/adsterra-smartlink'

export const metadata: Metadata = {
  title: 'Free Video Downloader — Save Videos from 1700+ Sites',
  description:
    'Paste any video link and download it in HD — Terabox, Instagram, TikTok, YouTube, Twitter/X, Facebook and 1700+ more supported sites. Free, no app, no signup.',
  keywords: [
    'video downloader',
    'free video downloader online',
    'download videos from any site',
    '1700 sites video downloader',
    'video to mp4 downloader',
    'online video downloader hd',
  ],
  alternates: {
    canonical: `${SITE_URL}/video-downloader`,
  },
  openGraph: {
    title: 'Free Video Downloader — Save Videos from 1700+ Sites',
    description:
      'Paste any video link and download it in HD — Terabox, Instagram, TikTok, YouTube, Twitter/X, Facebook and 1700+ more supported sites.',
    url: `${SITE_URL}/video-downloader`,
    siteName: SITE_NAME,
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Video Downloader — Save Videos from 1700+ Sites',
    description:
      'Paste any video link and download it in HD. Free, no app, no signup.',
    images: ['/og-image.png'],
  },
}

const CATEGORY_ORDER: DownloaderCategory[] = ['social', 'video', 'music', 'cloud']

// Group sites by category for the hub listing
function grouped() {
  return CATEGORY_ORDER.map((cat) => ({
    category: cat,
    label: CATEGORY_LABELS[cat],
    sites: downloaderSites.filter((s) => s.category === cat),
  })).filter((g) => g.sites.length > 0)
}

export default function VideoDownloaderHub() {
  const groups = grouped()

  // JSON-LD: ItemList of the per-site pages
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Supported sites for the CreatorTools Video Downloader',
    itemListElement: downloaderSites.map((site, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: `${site.name} Downloader`,
      url: `${SITE_URL}/video-downloader/${site.slug}`,
    })),
  }

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Which sites does the video downloader support?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The downloader engine supports 1,700+ sites — every social network, video platform and cloud service listed on this page, plus hundreds more. Dedicated guides with step-by-step instructions are available for the most popular ones.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is the video downloader free?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Every site on this page downloads free, with no signup, no app install and no watermark added to your files.',
        },
      },
      {
        '@type': 'Question',
        name: 'What formats can I download in?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Videos save as MP4 or WebM in the best quality the source offers, and audio can be extracted as MP3 or M4A. The format list is built from the actual link, so you always choose from real, available streams.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I download private or login-only content?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'No. The downloader reads links the way a logged-out visitor does, so only publicly accessible content works. It never asks for your account password.',
        },
      },
    ],
  }

  const appJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'CreatorTools Video Downloader',
    url: `${SITE_URL}/video-downloader`,
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description:
      'Free online video downloader supporting 1700+ sites including Instagram, TikTok, YouTube, Terabox, Twitter/X and Facebook. Paste a link, pick a format, download.',
  }

  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }}
      />

      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/logo.png" alt="CreatorTools" className="w-8 h-8 rounded-lg" />
            <span className="text-lg font-bold text-gray-800">
              Creator<span className="text-blue-500">Tools</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors"
            >
              All Tools
            </Link>
            <Link
              href="/?tool=universal-downloader"
              className="flex items-center gap-1.5 px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              Open Downloader
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#1E3A5F] via-[#2D5A8E] to-[#1A365D]" />
        <div className="relative max-w-6xl mx-auto px-6 py-16 md:py-24 text-center">
          <h1 className="text-3xl md:text-5xl font-bold text-white leading-tight">
            Video Downloader —{' '}
            <span className="bg-gradient-to-r from-blue-300 to-cyan-200 bg-clip-text text-transparent">
              1700+ Sites Supported
            </span>
          </h1>
          <p className="mt-4 text-base md:text-lg text-blue-100 max-w-2xl mx-auto leading-relaxed">
            Paste any video link and download it in HD — no app, no signup, no
            watermark. Below are step-by-step guides for the most popular
            sites; the downloader itself handles 1700+ more.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/?tool=universal-downloader"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-500 hover:bg-blue-400 text-white text-sm font-semibold rounded-xl transition-colors shadow-lg shadow-blue-500/25"
            >
              Paste a Link & Download
            </Link>
            <span className="text-sm text-blue-200">
              Free · Works on mobile & desktop
            </span>
          </div>
        </div>
      </section>
      
      {/* Ad: responsive banner */}
      <AdsterraBanner />
       
      {/* Site directory */}
      <main className="max-w-6xl mx-auto px-6 py-14">
        {groups.map((group) => (
          <section key={group.category} className="mb-12">
            <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-1">
              {group.label}
            </h2>
            <p className="text-sm text-gray-500 mb-5">
              Dedicated guides with formats, steps and FAQs for every{' '}
              {group.label.toLowerCase()} site below.
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.sites.map((site) => (
                <Link
                  key={site.slug}
                  href={`/video-downloader/${site.slug}`}
                  className="group rounded-2xl border border-gray-200 hover:border-blue-400 bg-white p-5 transition-all hover:shadow-lg hover:shadow-blue-500/5"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                      {site.name} Downloader
                    </h3>
                    <span className="text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity">
                      →
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-gray-500 leading-relaxed line-clamp-2">
                    {site.tagline}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {site.domains.slice(0, 2).map((d) => (
                      <span
                        key={d}
                        className="inline-block px-2 py-0.5 text-[11px] rounded-md bg-gray-50 border border-gray-200 text-gray-500"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}

        {/* 1700+ note */}
        <section className="mt-4 mb-12 rounded-2xl border border-blue-100 bg-blue-50/50 p-6 md:p-8">
          <h2 className="text-lg md:text-xl font-bold text-gray-900">
            Don&apos;t see your site? 1,700+ more are supported
          </h2>
          <p className="mt-3 text-sm md:text-base text-gray-600 leading-relaxed">
            The downloader runs on the yt-dlp engine, which supports over
            1,700 websites — social networks, video platforms, news sites,
            music services and cloud drives. If a public video link works in
            your browser, there is a very good chance it downloads here. Open
            the downloader, paste the link, and the available formats are
            detected automatically.
          </p>
          <Link
            href="/?tool=universal-downloader"
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Try the downloader →
          </Link>
        </section>

        {/* Usage FAQ */}
        <section className="mb-8">
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-5">
            Video Downloader FAQ
          </h2>
          <div className="space-y-4">
            {[
              {
                q: 'Which sites does the video downloader support?',
                a: 'The downloader engine supports 1,700+ sites — every social network, video platform and cloud service listed on this page, plus hundreds more. Dedicated guides are available for the most popular ones.',
              },
              {
                q: 'Is the video downloader free?',
                a: 'Yes. Every site on this page downloads free, with no signup, no app install and no watermark added to your files.',
              },
              {
                q: 'What formats can I download in?',
                a: 'Videos save as MP4 or WebM in the best quality the source offers, and audio can be extracted as MP3 or M4A. The format list comes from the actual link, so you always choose from real, available streams.',
              },
              {
                q: 'Can I download private or login-only content?',
                a: 'No. The downloader reads links the way a logged-out visitor does, so only publicly accessible content works. It never asks for your account password.',
              },
            ].map((item) => (
              <div
                key={item.q}
                className="rounded-xl border border-gray-200 bg-white p-5"
              >
                <h3 className="text-sm font-semibold text-gray-900">
                  {item.q}
                </h3>
                <p className="mt-2 text-sm text-gray-500 leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>
        {/* Ad: sponsored card */}
        <div className="max-w-4xl mx-auto pb-10">
          <AdsterraSmartlink variant="card" />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-gray-400">
            © {new Date().getFullYear()} CreatorTools — Video Downloader
          </p>
          <p className="text-xs text-gray-400 max-w-xl text-center sm:text-right">
            Please respect content creators and copyright laws. Download only
            content you have the right to save.
          </p>
        </div>
      </footer>
    </div>
  )
}
