import type { Metadata } from 'next'
import { Suspense } from 'react'
import { BusyNote } from '@/components/busy-note'
import { LinkButton } from '@/components/link-button'
import { ReportRoom } from '@/components/room/report-room'
import { ReportView } from '@/components/report-view'
import { EXAMPLES } from '@/lib/example-report'
import { getI18n } from '@/lib/i18n/server'
import { fill } from '@/lib/i18n/text'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.example }
}

export default async function ExamplePage() {
  const { locale, t } = await getI18n()
  const example = EXAMPLES[locale]
  return (
    <>
      <ReportRoom questions={example.questions} posting={{ title: example.jobTitle, company: example.company }}>
        <p className="mb-4"><span className="rounded-sm bg-marker px-2 py-1 font-semibold text-marker-foreground">{t.report.example}</span></p>
        <h1 className="text-4xl leading-none md:text-5xl">{fill(t.report.title, { job: example.jobTitle })}</h1>
        <p className="mt-3 text-lg">{example.company}</p>
      </ReportRoom>
      <div className="mx-auto w-full max-w-4xl px-5 pt-10 pb-20">
        <Suspense><BusyNote /></Suspense>
      <ReportView report={example.report} questions={example.questions} />
      <div className="mt-12 border-t border-border pt-8">
        <LinkButton href="/interview/new">{t.report.try}</LinkButton>
      </div>
      </div>
    </>
  )
}
