'use client'

import type { DeepPartial } from 'ai'
import type { ReactNode } from 'react'
import type { Report } from '@/lib/ai/schemas'
import { weakest } from '@/lib/ai/weakest'
import type { InterviewQuestion } from '@/lib/db/types'
import { useI18n } from '@/lib/i18n/client'
import { fill } from '@/lib/i18n/text'
import { Score } from './score'

type Props = {
  report: DeepPartial<Report>; questions: InterviewQuestion[]; streaming?: boolean
  title: ReactNode
  /** What to do after reading it. */
  actions: ReactNode
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2 className="mb-3 text-[1.375rem]">{title}</h2>
    {children}
  </section>
)

const Points = ({ items }: { items?: (string | undefined)[] }) => (
  <ul className="list-disc space-y-3 pl-5 marker:text-muted-foreground">{items?.map((item, i) => <li key={i}>{item}</li>)}</ul>
)

export function ReportView({ report, questions, streaming = false, title, actions }: Props) {
  const { t } = useI18n()
  const scored = questions.map(q => ({ position: q.position, text: q.text, score: q.answer?.score ?? 0 }))
  return (
    <div className="space-y-12" aria-busy={streaming}>
      <div className="flex flex-wrap items-center gap-x-10 gap-y-6 md:min-h-32">
        {report.overallScore !== undefined && <Score score={Math.min(10, Math.max(0, report.overallScore))} className="text-[6.5rem] md:text-[8rem]" />}
        <div className="flex-[1_1_22rem]">
          {title}
          {report.verdict && <p className="mt-3 text-[clamp(1.375rem,2.4vw,1.75rem)] leading-snug font-semibold tracking-tight text-balance">{report.verdict}</p>}
          {streaming && !report.verdict && <p className="mt-3 animate-pulse text-lg text-muted-foreground">{t.report.reading}</p>}
        </div>
      </div>

      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Section title={t.report.answers}>
          <ol className="divide-y divide-border border-b border-border">
            {questions.map(q => (
              <li key={q.id}>
                <details className="group">
                  <summary className="-mx-3 flex cursor-pointer list-none gap-4 rounded-2xl px-3 py-4 hover:bg-foreground/5 [&::-webkit-details-marker]:hidden">
                    <span className="w-9 shrink-0 text-[1.75rem] leading-none font-bold tabular-nums">{q.answer?.score ?? 0}<span className="sr-only"> {t.interview.outOf}</span></span>
                    <span className="flex-1">
                      <span className="block leading-snug font-medium">{q.text}</span>
                      <span className="mt-1.5 block leading-snug text-muted-foreground">{q.answer?.tip}</span>
                    </span>
                    <svg aria-hidden viewBox="0 0 10 6" className="mt-2 w-3 shrink-0 self-start fill-none stroke-muted-foreground stroke-2 transition-transform duration-300 group-open:rotate-180"><path d="m1 1 4 4 4-4" /></svg>
                  </summary>
                  <p className="mb-5 ml-13 rounded-2xl bg-foreground/5 p-4 leading-relaxed wrap-anywhere whitespace-pre-wrap">{q.answer?.text}</p>
                </details>
              </li>
            ))}
          </ol>
        </Section>
        <div className="space-y-7">
          {report.practiceNext && (
            <Section title={t.report.practice}>
              <ol className="list-decimal space-y-3 pl-6 marker:font-semibold">{report.practiceNext.map((item, i) => <li key={i} className="pl-1">{item}</li>)}</ol>
            </Section>
          )}
          {actions}
        </div>
      </div>

      {(report.strengths || report.weakSpots) && (
        <div className="grid gap-x-14 gap-y-12 md:grid-cols-2">
          <Section title={t.report.worked}><Points items={report.strengths} /></Section>
          {report.weakSpots && <Section title={t.report.heldBack}><Points items={report.weakSpots} /></Section>}
        </div>
      )}

      {report.strongerAnswer && (
        <Section title={fill(t.report.stronger, { n: weakest(scored).position })}>
          <p className="mb-4 max-w-prose text-muted-foreground">{weakest(scored).text}</p>
          <p className="max-w-prose text-xl leading-relaxed">{report.strongerAnswer}</p>
        </Section>
      )}
    </div>
  )
}
