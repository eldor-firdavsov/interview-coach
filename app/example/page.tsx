import type { Metadata } from 'next'
import { Suspense } from 'react'
import { BusyNote } from '@/components/busy-note'
import { LinkButton } from '@/components/link-button'
import { ReportRoom } from '@/components/room/report-room'
import { ReportView } from '@/components/report-view'
import { EXAMPLE } from '@/lib/example-report'

export const metadata: Metadata = { title: 'Example report' }

export default function ExamplePage() {
  return (
    <>
      <ReportRoom questions={EXAMPLE.questions} posting={{ title: EXAMPLE.jobTitle, company: EXAMPLE.company }}>
        <p className="mb-4"><span className="rounded-sm bg-marker px-2 py-1 font-semibold text-marker-foreground">Example</span></p>
        <h1 className="text-4xl leading-none md:text-5xl">Report for {EXAMPLE.jobTitle}</h1>
        <p className="mt-3 text-lg">{EXAMPLE.company}</p>
      </ReportRoom>
      <div className="mx-auto w-full max-w-4xl px-5 pt-10 pb-20">
        <Suspense><BusyNote /></Suspense>
      <ReportView report={EXAMPLE.report} questions={EXAMPLE.questions} />
      <div className="mt-12 border-t border-border pt-8">
        <LinkButton href="/interview/new">Try it yourself</LinkButton>
      </div>
      </div>
    </>
  )
}
