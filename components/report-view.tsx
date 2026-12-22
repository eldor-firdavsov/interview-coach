'use client'

import type { DeepPartial } from 'ai'
import { type ReactNode, useState } from 'react'
import { CIRCLE, CROSS, Paper, Stroke, TICK } from '@/components/paper'
import type { Report } from '@/lib/ai/schemas'
import { weakest } from '@/lib/ai/weakest'
import type { InterviewQuestion } from '@/lib/db/types'
import { useI18n } from '@/lib/i18n/client'
import { fill } from '@/lib/i18n/text'
import { cn } from '@/lib/utils'

type Props = {
  report: DeepPartial<Report>; questions: InterviewQuestion[]; streaming?: boolean
  title: ReactNode
  /** What to do after reading it. */
  actions: ReactNode
}

const TILTS = [-1.6, 1.2, -0.7, 1.5, -1.1]

/** A strip of tape stuck on the table with a heading written on it. */
const Tape = ({ children, tilt = -2 }: { children: ReactNode; tilt?: number }) => (
  <h2 style={{ rotate: `${tilt}deg` }} className="tape mb-5 inline-block px-5 py-1.5 text-[1.375rem]">{children}</h2>
)

/** A score in the interviewer's red pen, circled. */
function Marked({ score, large = false, delay }: { score: number; large?: boolean; delay?: number }) {
  const { t } = useI18n()
  return (
    <span className={cn('relative inline-grid shrink-0 place-items-center', large ? 'size-44' : 'size-16')}>
      <span className={cn('hand text-pen leading-none font-bold', large ? 'text-[8.5rem]' : 'text-[2.9rem]')}>
        {score}<span className="sr-only"> {t.interview.outOf}</span>
      </span>
      <Stroke d={CIRCLE} delay={delay} className={cn('absolute inset-0 size-full stroke-pen', large ? '[stroke-width:3]' : '[stroke-width:5]')} />
    </span>
  )
}

/** One answer: the question and the interviewer's note on the front, what was said on the back. */
function AnswerPaper({ question, index }: { question: InterviewQuestion; index: number }) {
  const { t } = useI18n()
  const [turned, setTurned] = useState(false)
  return (
    <li className="flip" style={{ perspective: '1400px' }}>
      <Paper tilt={TILTS[index]} delay={index * 0.12} className="h-full bg-transparent! shadow-none!">
        <div data-turned={turned || undefined} className="card grid h-full">
          <div inert={turned} className="face paper-face flex flex-col p-6">
            <div className="flex items-start justify-between gap-3">
              <p className="pt-1 text-sm text-muted-foreground">{fill(t.report.question, { n: question.position })}, {t.interview.types[question.type].toLowerCase()}</p>
              <Marked score={question.answer?.score ?? 0} delay={0.5 + index * 0.12} />
            </div>
            <h3 className="mt-1 leading-snug font-semibold">{question.text}</h3>
            <p className="hand write mt-4 text-[1.6rem] leading-[1.15] text-ink" style={{ '--write-delay': `${0.9 + index * 0.12}s` } as React.CSSProperties}>{question.answer?.tip}</p>
            <button type="button" aria-expanded={turned} onClick={() => setTurned(true)} className="plain mt-auto self-start pt-3">{t.report.turn}</button>
          </div>
          <div inert={!turned} className={cn('face back paper-face ruled flex flex-col overflow-hidden p-6 transition-[visibility] delay-300', !turned && 'invisible')}>
            <p className="text-sm text-muted-foreground">{t.interview.answer}</p>
            <p className="mt-2 min-h-0 flex-1 overflow-auto leading-[1.75rem] wrap-anywhere whitespace-pre-wrap">{question.answer?.text}</p>
            <button type="button" onClick={() => setTurned(false)} className="plain mt-2 self-start">{t.report.back}</button>
          </div>
        </div>
      </Paper>
    </li>
  )
}

function Marks({ title, items, mark, tilt, delay }: { title: string; items?: (string | undefined)[]; mark: 'tick' | 'cross'; tilt: number; delay: number }) {
  return (
    <Paper as="section" tilt={tilt} delay={delay} className="p-7">
      <h2 className="mb-4 text-[1.375rem]">{title}</h2>
      <ul className="space-y-4">
        {items?.map((item, i) => (
          <li key={i} className="flex gap-3">
            <Stroke d={mark === 'tick' ? TICK : CROSS} delay={0.6 + i * 0.25} className={cn('mt-1 size-5 shrink-0 [stroke-width:12]', mark === 'tick' ? 'stroke-ink' : 'stroke-pen')} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </Paper>
  )
}

/** The report, as the papers the interviewer leaves on the table. */
export function ReportView({ report, questions, streaming = false, title, actions }: Props) {
  const { t } = useI18n()
  const scored = questions.map(q => ({ position: q.position, text: q.text, score: q.answer?.score ?? 0 }))
  return (
    <div className="space-y-14 md:space-y-20" aria-busy={streaming}>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:gap-14">
        <Paper tilt={-1} className="relative px-6 pt-10 pb-8 md:px-11 md:pt-12 md:pb-11">
          <span aria-hidden className="clip" />
          {title}
          <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-2">
            {report.overallScore !== undefined && <Marked score={Math.min(10, Math.max(0, report.overallScore))} large delay={0.6} />}
            <div className="min-h-24 flex-[1_1_18rem]">
              {report.verdict && (
                <p className="hand write text-[clamp(2rem,3.4vw,2.6rem)] leading-[1.05] text-ink" style={{ '--write-delay': '1s' } as React.CSSProperties}>
                  <span className="mark">{report.verdict}</span>
                </p>
              )}
              {streaming && !report.verdict && <p className="animate-pulse text-lg text-muted-foreground">{t.report.reading}</p>}
            </div>
          </div>
        </Paper>
        <Paper as="section" tilt={2.2} delay={0.35} className="note p-7 pb-8">
          <span aria-hidden className="tape-piece" />
          <h2 className="mb-3 text-[1.375rem]">{t.report.practice}</h2>
          {report.practiceNext
            ? <ol className="hand mb-6 list-decimal space-y-2 pl-7 text-[1.65rem] leading-[1.1] marker:text-[1.4rem]">{report.practiceNext.map((item, i) => <li key={i} className="pl-1">{item}</li>)}</ol>
            : <p className="mb-6 animate-pulse text-muted-foreground">{streaming ? t.report.reading : ''}</p>}
          {actions}
        </Paper>
      </div>

      <section>
        <Tape>{t.report.answers}</Tape>
        <ol className="grid gap-x-7 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {questions.map((q, i) => <AnswerPaper key={q.id} question={q} index={i} />)}
        </ol>
      </section>

      {(report.strengths || report.weakSpots) && (
        <div className="grid items-start gap-8 md:grid-cols-2 md:gap-10">
          <Marks title={t.report.worked} items={report.strengths} mark="tick" tilt={-1.2} delay={0} />
          {report.weakSpots && <Marks title={t.report.heldBack} items={report.weakSpots} mark="cross" tilt={1} delay={0.15} />}
        </div>
      )}

      {report.strongerAnswer && (
        <Paper as="section" tilt={-0.5} className="ruled margin mx-auto max-w-[860px] py-8 pr-7 pl-16 md:py-10 md:pr-12 md:pl-24">
          <h2 className="text-[1.375rem]">{fill(t.report.stronger, { n: weakest(scored).position })}</h2>
          <p className="mt-2 text-muted-foreground">{weakest(scored).text}</p>
          <p className="mt-5 text-xl leading-[2rem]">{report.strongerAnswer}</p>
        </Paper>
      )}
    </div>
  )
}
