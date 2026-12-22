import type { MetadataRoute } from 'next'
import { SITE } from '@/lib/site'

// Private pages say "noindex" themselves. Blocking them here would stop crawlers from reading that.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: '/api/' }, sitemap: `${SITE}/sitemap.xml` }
}
