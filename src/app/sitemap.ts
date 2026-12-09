import { MetadataRoute } from 'next'
import { SITE_URL, toolsSEO, getAllSlugs } from '@/lib/seo-config'
import { getAllBlogSlugs } from '@/lib/blog-data'
import { downloaderSites } from '@/lib/downloader-sites'

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()

  // Home page
  const homePage: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
  ]

  // SEO landing pages at /tools/[slug] — these are the highest-value
  // pages for organic search, so they get priority 0.9
  const seenSlugs = new Set<string>()
  const seoLandingPages: MetadataRoute.Sitemap = []

  for (const slug of getAllSlugs()) {
    if (seenSlugs.has(slug)) continue
    seenSlugs.add(slug)

    seoLandingPages.push({
      url: `${SITE_URL}/tools/${slug}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    })
  }

  // Video downloader hub + per-site landing pages — high-value
  // programmatic SEO pages for download queries
  const downloaderPages: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/video-downloader`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    ...downloaderSites.map((site) => ({
      url: `${SITE_URL}/video-downloader/${site.slug}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    })),
  ]

  // NOTE: /?tool=viewId URLs are intentionally NOT listed in the sitemap.
  // They are app-state variants of the homepage (canonical: "/") — listing
  // them caused Google Search Console issues:
  //   - "Duplicate without user-selected canonical"
  //   - "Crawled - currently not indexed"
  // The canonical SEO pages for each tool live at /tools/[slug] above.
  // The only sanctioned entry point to tool views is via those landing pages.

  // Blog pages — /blog and /blog/[slug]
  const blogPages: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/blog`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
  ]

  for (const slug of getAllBlogSlugs()) {
    blogPages.push({
      url: `${SITE_URL}/blog/${slug}`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    })
  }

  return [...homePage, ...seoLandingPages, ...downloaderPages, ...blogPages]
}
