'use client'

import { useI18n } from '@/lib/i18n/client'
import { LOCALE_COOKIE, LOCALE_NAMES, LOCALES, splitLocale } from '@/lib/i18n/config'
import { keepDrafts } from '@/lib/i18n/use-draft'
import { cn } from '@/lib/utils'

function switchTo(locale: string) {
  keepDrafts()
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`
  // An address like /ru/example would switch straight back, so continue at /example.
  const { locale: named, path } = splitLocale(location.pathname)
  if (named) location.replace(path + location.search)
  else location.reload()
}

/** The browser's own list, laid invisibly over a short label, so it fits next to the links on a phone. */
export function LanguagePicker({ className }: { className: string }) {
  const { locale, t } = useI18n()
  return (
    <span className={cn('relative gap-1.5 has-focus-visible:outline-3 has-focus-visible:outline-ring', className)}>
      <span aria-hidden className="uppercase sm:hidden">{locale}</span>
      <span aria-hidden className="hidden sm:inline">{LOCALE_NAMES[locale]}</span>
      <svg aria-hidden viewBox="0 0 10 6" className="w-2.5 fill-none stroke-current stroke-2"><path d="m1 1 4 4 4-4" /></svg>
      <select
        aria-label={t.nav.language} value={locale} onChange={e => switchTo(e.target.value)}
        className="absolute inset-0 w-full cursor-pointer text-base text-black opacity-0"
      >
        {LOCALES.map(l => <option key={l} value={l} lang={l}>{LOCALE_NAMES[l]}</option>)}
      </select>
    </span>
  )
}
