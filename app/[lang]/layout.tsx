import type { Metadata } from 'next'
import { Gabarito, Onest, Rubik, Sora } from 'next/font/google'
import Link from 'next/link'
import { ConnectionNote } from '@/components/connection-note'
import { SiteHeader } from '@/components/site-header'
import { I18nProvider } from '@/lib/i18n/client'
import { LOCALES } from '@/lib/i18n/config'
import { clientTexts, getI18n } from '@/lib/i18n/server'
import '../globals.css'

const display = Gabarito({ variable: '--font-display', subsets: ['latin'] })
const body = Sora({ variable: '--font-body', subsets: ['latin'] })
// Gabarito and Sora have no Cyrillic letters. These are their closest matches that do.
const cyrillicDisplay = Rubik({ variable: '--font-display', subsets: ['cyrillic', 'latin'], preload: false })
const cyrillicBody = Onest({ variable: '--font-body', subsets: ['cyrillic', 'latin'], preload: false })

export const generateStaticParams = () => LOCALES.map(lang => ({ lang }))

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n()
  return {
    title: { default: t.meta.title, template: '%s | Markup' },
    description: t.meta.description,
    openGraph: {
      type: 'website', siteName: 'Markup', locale, title: t.meta.title, description: t.meta.description,
      images: [{ url: `/og/${locale}.jpg`, width: 1200, height: 630, alt: t.meta.picture }],
    },
    twitter: { card: 'summary_large_image' },
  }
}

export default async function RootLayout({ children }: LayoutProps<'/[lang]'>) {
  const { locale, t } = await getI18n()
  const fonts = locale === 'ru' ? [cyrillicDisplay, cyrillicBody] : [display, body]
  return (
    <html lang={locale} data-scroll-behavior="smooth" className={`${fonts.map(f => f.variable).join(' ')} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <I18nProvider locale={locale} t={clientTexts(t)}>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-30 focus:bg-card focus:p-3">
            {t.nav.skip}
          </a>
          <SiteHeader />
          <main id="main" className="flex-1">{children}</main>
          <footer className="relative px-5 py-6 text-sm text-muted-foreground md:px-14">
            <Link href="/privacy" className="inline-block py-2 underline-offset-4 hover:underline">{t.nav.privacy}</Link>
          </footer>
          <ConnectionNote />
        </I18nProvider>
      </body>
    </html>
  )
}
