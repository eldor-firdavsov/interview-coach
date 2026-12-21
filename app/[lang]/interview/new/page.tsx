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
      <h1 className="text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.08]">{t.form.heading}</h1>
      <p className="mt-3 mb-6 text-lg text-muted-foreground">{t.form.intro}</p>
    </StartRoom>
  )
}
