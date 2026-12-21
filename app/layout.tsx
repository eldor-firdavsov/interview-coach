import type { Metadata } from 'next'
import { Hanken_Grotesk, Literata } from 'next/font/google'
import Link from 'next/link'
import { SiteHeader } from '@/components/site-header'
import './globals.css'

const coach = Hanken_Grotesk({ variable: '--font-coach', subsets: ['latin'] })
const candidate = Literata({ variable: '--font-candidate', subsets: ['latin'] })

export const metadata: Metadata = {
  title: { default: 'Markup: interview practice for one specific job', template: '%s | Markup' },
  description: 'Paste a job description, answer five questions written for it, and get honest feedback on every answer.',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${coach.variable} ${candidate.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:bg-card focus:p-3">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1">{children}</main>
        <footer className="mx-auto w-full max-w-5xl px-5 py-6 text-sm text-muted-foreground">
          <Link href="/privacy" className="inline-block py-2 underline-offset-4 hover:underline">Privacy</Link>
        </footer>
      </body>
    </html>
  )
}
