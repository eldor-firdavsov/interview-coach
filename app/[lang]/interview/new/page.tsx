import type { Metadata } from 'next'
import { StartRoom } from '@/components/room/scenes'
import { getI18n } from '@/lib/i18n/server'
import { SAMPLES } from '@/lib/samples'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.newInterview }
}

export default async function NewInterviewPage() {
  const { locale, t } = await getI18n()
  return (
    <StartRoom samples={SAMPLES[locale]}>
      <h1 className="text-4xl leading-none xl:text-5xl">{t.form.heading}</h1>
      <p className="mt-4 mb-7 max-w-prose text-lg text-muted-foreground">{t.form.intro}</p>
    </StartRoom>
  )
}
