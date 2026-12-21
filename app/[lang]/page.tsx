import type { Metadata } from 'next'
import { HomeStory } from '@/components/room/home-story'
import { EXAMPLES } from '@/lib/example-report'
import { LOCALES } from '@/lib/i18n/config'
import { getI18n } from '@/lib/i18n/server'
import { SAMPLES } from '@/lib/samples'

// Tells search engines about the other languages.
export const metadata: Metadata = {
  alternates: { languages: { ...Object.fromEntries(LOCALES.map(l => [l, `/${l}`])), 'x-default': '/' } },
}

export default async function HomePage() {
  const { locale } = await getI18n()
  const { jobTitle, company, questions } = EXAMPLES[locale]
  return <HomeStory example={{ jobTitle, company, questions }} samples={SAMPLES[locale]} />
}
