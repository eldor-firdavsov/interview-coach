import type { Locale } from '@/lib/i18n/config'

// Not every browser knows Uzbek dates, so these are written out.
const UZBEK_MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek']

/** Fixed to UTC so the server and the browser always agree. */
export function formatDate(iso: string, locale: Locale = 'en'): string {
  const date = new Date(iso)
  if (locale === 'uz') return `${date.getUTCDate()}-${UZBEK_MONTHS[date.getUTCMonth()]}, ${date.getUTCFullYear()}`
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date)
}
