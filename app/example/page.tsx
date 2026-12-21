import type { Metadata } from 'next'
import { Suspense } from 'react'
import { BusyNote } from '@/components/busy-note'
import { LinkButton } from '@/components/link-button'
import { ReportView } from '@/components/report-view'
import { interviewTitle } from '@/lib/db/types'
import { EXAMPLE } from '@/lib/example-report'

export const metadata: Metadata = { title: 'Example report' }

export default function ExamplePage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-5 pt-8 pb-20">
      <Suspense><BusyNote /></Suspense>
      <h1 className="mb-8 flex flex-wrap items-center gap-3 text-lg font-semibold text-muted-foreground">
        <span className="rounded-sm bg-primary px-2 py-0.5 text-base text-primary-foreground">Example</span>
        Report for {interviewTitle(EXAMPLE)}
      </h1>
      <ReportView report={EXAMPLE.report} questions={EXAMPLE.questions} />
      <div className="mt-12 border-t border-border pt-8">
        <LinkButton href="/interview/new">Try it yourself</LinkButton>
      </div>
    </div>
  )
}
