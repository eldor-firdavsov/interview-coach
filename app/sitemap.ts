import type { MetadataRoute } from 'next'
import { LOCALES } from '@/lib/i18n/config'
import { pageAlternates, PUBLIC_PATHS, SITE } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.flatMap(path => LOCALES.map(locale => {
    const { canonical, languages } = pageAlternates(path, locale)
    return {
      url: SITE + canonical,
      alternates: { languages: Object.fromEntries(Object.entries(languages).map(([l, address]) => [l, SITE + address])) },
    }
  }))
}
