import type { Metadata } from 'next'
import { HomeStory } from '@/components/room/home-story'
import { EXAMPLES } from '@/lib/example-report'
import { getI18n } from '@/lib/i18n/server'
import { SAMPLES } from '@/lib/samples'
import { pageAlternates, SITE } from '@/lib/site'

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: pageAlternates('/', (await getI18n()).locale) }
}

export default async function HomePage() {
  const { locale, t } = await getI18n()
  const { jobTitle, company, questions } = EXAMPLES[locale]
  // Tells search engines this is a free app, not an article.
  const about = {
    '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Markup', url: `${SITE}/${locale}`,
    description: t.meta.description, inLanguage: locale, image: `${SITE}/og/room-${locale}.jpg`,
    applicationCategory: 'EducationalApplication', operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(about).replace(/</g, '\\u003c') }} />
      <HomeStory example={{ jobTitle, company, questions }} samples={SAMPLES[locale]} />
    </>
  )
}
