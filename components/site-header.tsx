'use client'

import Link from 'next/link'
import { LanguagePicker } from '@/components/language-picker'
import { useI18n } from '@/lib/i18n/client'

export function SiteHeader() {
  const { t } = useI18n()
  return (
    <header className="site-header flex h-19 w-full items-center justify-between gap-2 px-5 md:px-14">
      <Link href="/" className="rounded-md bg-marker px-3 py-1.5 font-heading text-xl font-extrabold tracking-tight text-marker-foreground">
        Markup
      </Link>
      <div className="flex text-sm font-semibold whitespace-nowrap md:gap-1.5">
        <nav aria-label={t.nav.main} className="flex md:gap-1.5">
          <Link href="/interview/new" className="rounded-md px-2 py-2.5 hover:bg-secondary md:px-3">{t.nav.practice}</Link>
          <Link href="/dashboard" className="rounded-md px-2 py-2.5 hover:bg-secondary md:px-3">{t.nav.interviews}</Link>
        </nav>
        <LanguagePicker />
      </div>
    </header>
  )
}
