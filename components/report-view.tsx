'use client'

import type { DeepPartial } from 'ai'
import type { ReactNode } from 'react'
import type { Report } from '@/lib/ai/schemas'
import { weakest } from '@/lib/ai/weakest'
import type { InterviewQuestion } from '@/lib/db/types'
import { useI18n } from '@/lib/i18n/client'
import { fill } from '@/lib/i18n/text'
import { MarkedAnswer } from './marked-answer'
import { ScoreStrip } from './score-strip'

type Props = { report: DeepPartial<Report>; questions: InterviewQuestion[]; streaming?: boolean }

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2 className="mb-3 text-xl">{title}</h2>
    {children}
  </section>
)

function Points({ items, mark }: { items?: (string | undefined)[]; mark: string }) {
  return (
    <ul className="space-y-3">
      {items?.map((item, i) => <li key={i} className={`border-l-4 pl-4 ${mark}`}>{item}</li>)}
    </ul>
  )
}

export function ReportView({ report, questions, streaming = false }: Props) {
  const { t } = useI18n()
  const scored = questions.map(q => ({ position: q.position, text: q.text, score: q.answer?.score ?? 0 }))
  return (
    <div className="space-y-12" aria-busy={streaming}>
      <div className="min-h-28">
        {report.overallScore !== undefined && <ScoreStrip score={Math.min(10, Math.max(0, report.overallScore))} large />}
        {report.verdict && <p className="mt-4 max-w-prose text-2xl leading-snug font-medium">{report.verdict}</p>}
        {streaming && !report.verdict && <p className="text-lg text-muted-foreground">{t.report.reading}</p>}
      </div>

      {(report.strengths || report.weakSpots) && (
        <div className="grid gap-10 md:grid-cols-2">
          <Section title={t.report.worked}><Points items={report.strengths} mark="border-marker" /></Section>
          {report.weakSpots && <Section title={t.report.heldBack}><Points items={report.weakSpots} mark="border-correction" /></Section>}
        </div>
      )}

      {report.strongerAnswer && (
        <Section title={fill(t.report.stronger, { n: weakest(scored).position })}>
          <p className="mb-4 max-w-prose text-muted-foreground">{weakest(scored).text}</p>
          <p className="max-w-prose bg-card p-6 text-lg leading-relaxed ring-1 ring-border">{report.strongerAnswer}</p>
        </Section>
      )}

      {report.practiceNext && (
        <Section title={t.report.practice}>
          <ol className="max-w-prose list-decimal space-y-2 pl-5 marker:font-bold marker:text-primary">
            {report.practiceNext.map((item, i) => <li key={i} className="pl-1">{item}</li>)}
          </ol>
        </Section>
      )}

      <Section title={t.report.answers}>
        <ol className="divide-y divide-border">
          {questions.map(q => (
            <li key={q.id} className="py-8 first:pt-3">
              <p className="text-sm font-medium text-muted-foreground">{fill(t.report.question, { n: q.position })} · {t.interview.types[q.type]}</p>
              <h3 className="mt-1 mb-4 max-w-prose text-lg font-semibold">{q.text}</h3>
              {q.answer && <MarkedAnswer text={q.answer.text} score={q.answer.score ?? 0} tip={q.answer.tip ?? ''} />}
            </li>
          ))}
        </ol>
      </Section>
    </div>
  )
}
