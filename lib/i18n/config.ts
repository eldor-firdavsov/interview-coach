export const LOCALES = ['en', 'ru', 'uz'] as const
export type Locale = (typeof LOCALES)[number]

/** Each language in its own words, so people can find theirs. */
export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', ru: 'Русский', uz: 'Oʻzbekcha' }
export const LOCALE_COOKIE = 'lang'

export const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale)

/** The saved choice if there is one, otherwise the best match for the browser's own setting. */
export function chooseLocale(saved: string | undefined, acceptLanguage: string | null): Locale {
  if (isLocale(saved)) return saved
  const wanted = (acceptLanguage ?? '').split(',')
    .map(entry => {
      const [tag, ...options] = entry.trim().split(';')
      const weight = options.find(o => o.trim().startsWith('q='))
      return { language: tag.split('-')[0].toLowerCase(), weight: weight ? Number(weight.trim().slice(2)) || 0 : 1 }
    })
    .sort((a, b) => b.weight - a.weight)
  return wanted.map(w => w.language).find(isLocale) ?? 'en'
}

/** Separates a leading language from the rest: "/ru/example" is Russian and "/example". */
export function splitLocale(pathname: string): { locale: Locale | null; path: string } {
  const [, first, ...rest] = pathname.split('/')
  return isLocale(first) ? { locale: first, path: `/${rest.join('/')}` } : { locale: null, path: pathname }
}
