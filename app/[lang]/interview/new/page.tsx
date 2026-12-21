import type { Metadata } from 'next'
import { StartForm } from '@/components/start-form'
import { getI18n } from '@/lib/i18n/server'
import { SAMPLES } from '@/lib/samples'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.newInterview }
}

export default async function NewInterviewPage() {
  const { locale, t } = await getI18n()
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-8 pb-20">
      <h1 className="text-3xl sm:text-5xl">{t.form.heading}</h1>
      <p className="mt-3 mb-8 max-w-prose text-lg text-muted-foreground">
        {t.form.intro}
      </p>
      <StartForm samples={SAMPLES[locale]} />
    </div>
  )
}
