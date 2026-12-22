import { LOCALES, type Locale } from '@/lib/i18n/config'

/** The site's one public address. Preview deployments name it too, so search engines never list a copy. */
export const SITE = 'https://interview-coach-chi-one.vercel.app'

/** The pages worth finding in a search. The rest belong to one person or hold nothing to read. */
export const PUBLIC_PATHS = ['/', '/interview/new', '/example', '/privacy']

/** Public by design: a file with this name proves to Bing, Yandex and others that a page announcement is ours. */
export const INDEXNOW_KEY = '08d8cb552341362f061645db42c00782'

const inLanguage = (path: string, locale: Locale) => `/${locale}${path === '/' ? '' : path}`

/** Tells search engines which address is the main one, and where the other languages are. */
export const pageAlternates = (path: string, locale: Locale) => ({
  canonical: inLanguage(path, locale),
  languages: { ...Object.fromEntries(LOCALES.map(l => [l, inLanguage(path, l)])), 'x-default': path },
})
