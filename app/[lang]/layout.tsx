import type { Metadata } from 'next'
import { Caveat } from 'next/font/google'
import Link from 'next/link'
import { ConnectionNote } from '@/components/connection-note'
import { RoomStage } from '@/components/room/room'
import { SiteHeader } from '@/components/site-header'
import { I18nProvider } from '@/lib/i18n/client'
import { LOCALE_NAMES, LOCALES } from '@/lib/i18n/config'
import { clientTexts, getI18n } from '@/lib/i18n/server'
import { SITE } from '@/lib/site'
import '../globals.css'

// The interviewer's handwriting on the notes. It has Latin, Uzbek and Cyrillic letters.
const hand = Caveat({ variable: '--font-hand', subsets: ['latin', 'latin-ext', 'cyrillic'], preload: false })

export const generateStaticParams = () => LOCALES.map(lang => ({ lang }))

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n()
  return {
    metadataBase: new URL(SITE),
    title: { default: t.meta.title, template: '%s | Markup' },
    description: t.meta.description,
    openGraph: {
      type: 'website', siteName: 'Markup', locale, title: t.meta.title, description: t.meta.description,
      images: [{ url: `/og/room-${locale}.jpg`, width: 1200, height: 630, alt: t.meta.picture }],
    },
    twitter: { card: 'summary_large_image' },
  }
}

export default async function RootLayout({ children }: LayoutProps<'/[lang]'>) {
  const { locale, t } = await getI18n()
  return (
    <html lang={locale} data-scroll-behavior="smooth" className={`${hand.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <I18nProvider locale={locale} t={clientTexts(t)}>
          <a href="#main" className="panel sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-30 focus:rounded-2xl focus:p-3">
            {t.nav.skip}
          </a>
          <RoomStage>
            <SiteHeader />
            <main id="main" className="flex-1">{children}</main>
            <footer className="flex flex-wrap gap-x-7 bg-room px-5 py-2 text-[0.9375rem] text-white md:px-10">
              <Link href="/privacy" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{t.nav.privacy}</Link>
              <a href="https://github.com/eldor-firdavsov/interview-coach" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">GitHub</a>
              {/* Plain links, because crawlers can't use the language menu. */}
              {LOCALES.map(l => (
                <a key={l} href={`/${l}`} hrefLang={l} lang={l} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{LOCALE_NAMES[l]}</a>
              ))}
            </footer>
          </RoomStage>
          <ConnectionNote />
        </I18nProvider>
      </body>
    </html>
  )
}
