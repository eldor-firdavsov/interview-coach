'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { LinkButton } from '@/components/link-button'
import { Notice } from '@/components/notice'
import { InterviewRoom } from '@/components/room/interview-room'
import type { Phase } from '@/components/room/motion'
import { Score } from '@/components/score'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { InterviewQuestion } from '@/lib/db/types'
import { useI18n } from '@/lib/i18n/client'
import { fill, plural } from '@/lib/i18n/text'
import { useDraft } from '@/lib/i18n/use-draft'
import { ANSWER, textLength } from '@/lib/limits'

type Props = {
  id: string; questions: InterviewQuestion[]; startAt: number
  posting: { title: string; company: string | null }
}

type Problem = 'scoreBusy' | 'signedOut' | 'answerOffline' | 'answerFailed'

export function InterviewRunner({ id, questions, startAt, posting }: Props) {
  const { locale, t } = useI18n()
  const [position, setPosition] = useState(startAt)
  const question = questions[position - 1]
  const [draft, setDraft] = useState(question.answer?.text ?? '')
  // Once saved, the text can't change, so a retry sends exactly what was stored.
  const [saved, setSaved] = useState(question.answer !== null)
  const [result, setResult] = useState<{ score: number; tip: string }>()
  const [scores, setScores] = useState(() => questions.map(q => q.answer?.score ?? null))
  const [sending, setSending] = useState(false)
  const [problem, setProblem] = useState<Problem | undefined>(question.answer ? 'scoreBusy' : undefined)
  const [noticeOpen, setNoticeOpen] = useState(false)
  useDraft(`answer-${question.id}`, saved ? '' : draft, setDraft)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => { if (position !== startAt) heading.current?.focus() }, [position, startAt])

  const fail = (reason: Problem) => {
    setProblem(reason)
    setNoticeOpen(true)
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault()
    setSending(true)
    setProblem(undefined)
    setNoticeOpen(false)
    try {
      const res = await fetch(`/api/interviews/${id}/answers`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ questionId: question.id, answer: draft }),
      })
      const body = await res.json()
      if (res.ok) {
        setSaved(true)
        setDraft(body.text) // An earlier submission may be the one that counted.
        setResult(body)
        setScores(all => all.with(position - 1, body.score))
      } else if (body.error === 'scoring_failed') {
        setSaved(true)
        fail('scoreBusy')
      } else if (body.error === 'out_of_order') {
        return location.reload() // This interview moved on in another tab.
      } else {
        fail(res.status === 401 || res.status === 404 ? 'signedOut' : 'answerFailed')
      }
    } catch {
      fail('answerOffline')
    }
    setSending(false)
  }

  function next() {
    setPosition(position + 1)
    setDraft('')
    setSaved(false)
    setResult(undefined)
  }

  const length = textLength(draft)
  const phase: Phase = result ? 'scored' : sending ? 'writing' : 'answering'
  return (
    <InterviewRoom phase={phase} position={position} total={questions.length} result={result} posting={posting}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p>{fill(t.interview.question, { n: position, total: questions.length })}, {t.interview.types[question.type].toLowerCase()}</p>
        <div aria-hidden className="flex gap-1.5 text-sm font-semibold">
          {scores.map((score, i) => (
            <span
              key={questions[i].id}
              className={`grid size-7 place-items-center rounded-full transition-colors duration-500 ${score !== null ? 'bg-foreground text-background' : i === position - 1 ? 'bg-marker text-marker-foreground' : 'bg-foreground/10'}`}
            >
              {score ?? i + 1}
            </span>
          ))}
        </div>
      </div>
      <h1 ref={heading} tabIndex={-1} className="mt-3 mb-5 text-[clamp(1.375rem,2.4vw,1.8rem)] leading-tight outline-none">
        {!result && <span className="mb-2 block text-base leading-normal font-normal tracking-normal text-muted-foreground">{t.interview.says[position - 1]}</span>}
        {question.text}
      </h1>

      {!result && (
        <form onSubmit={submit}>
          <Label htmlFor="answer" className="mb-2">{t.interview.answer}</Label>
          <Textarea
            id="answer" value={draft} onChange={e => setDraft(e.target.value)} readOnly={saved || sending}
            aria-describedby="answer-help" className="h-32 md:h-40"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <p id="answer-help" className={`max-w-[26em] text-sm ${length > ANSWER.max ? 'text-destructive' : 'text-muted-foreground'}`}>
              {length > ANSWER.max ? plural(locale, t.form.tooLong, length - ANSWER.max) : t.interview.help}
            </p>
            <Button type="submit" className="max-sm:w-full" disabled={sending || length < ANSWER.min || length > ANSWER.max}>
              {sending ? t.interview.reading : problem ? t.interview.retry : t.interview.submit}
            </Button>
          </div>
        </form>
      )}

      {problem && noticeOpen && (
        <Notice notice={t.notice[problem]} onClose={() => setNoticeOpen(false)}>
          {problem === 'signedOut'
            ? <LinkButton href={`/sign-in?next=/interview/${id}`}>{t.notice.signIn}</LinkButton>
            : <Button onClick={() => void submit()}>{t.interview.retry}</Button>}
        </Notice>
      )}

      <div aria-live="polite">
        {problem === 'scoreBusy' && !noticeOpen && <p className="mt-4">{t.notice.scoreBusy.title}. {t.notice.scoreBusy.text}</p>}
        {result && (
          <div className="rise flex flex-wrap items-center gap-x-8 gap-y-4 rounded-[20px] bg-card p-6">
            <Score score={result.score} className="text-[5.5rem]" />
            <p className="flex-[1_1_17rem] text-xl leading-snug">{result.tip}</p>
          </div>
        )}
      </div>

      {result && (
        <div className="mt-4 flex justify-end">
          {position < questions.length
            ? <Button className="max-sm:w-full" onClick={next}>{t.interview.next}</Button>
            : <LinkButton href={`/interview/${id}/report`} className="max-sm:w-full">{t.interview.toReport}</LinkButton>}
        </div>
      )}
    </InterviewRoom>
  )
}
