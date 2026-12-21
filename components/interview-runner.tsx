'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { LinkButton } from '@/components/link-button'
import { Notice } from '@/components/notice'
import { MarkedAnswer } from '@/components/marked-answer'
import { InterviewRoom } from '@/components/room/interview-room'
import type { Phase } from '@/components/room/motion'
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
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <InterviewRoom
        phase={phase} position={position} total={questions.length} result={result} posting={posting}
        // On a phone the room stays in view only while there is something happening in it.
        className={`${phase === 'answering' ? 'relative' : 'sticky top-0 z-10'} h-[32svh] lg:sticky lg:top-0 lg:order-2 lg:h-[calc(100svh-4.75rem)]`}
      />
      <div className="mx-auto w-full max-w-2xl px-5 pt-7 pb-16 lg:px-14 lg:pt-10">
      <div aria-hidden className="mb-6 flex gap-1.5">
        {questions.map(q => (
          <span key={q.id} className={`h-1.5 flex-1 ${q.position < position || (q.position === position && result) ? 'bg-primary' : 'bg-border'}`} />
        ))}
      </div>
      <p className="font-medium text-muted-foreground">{fill(t.interview.question, { n: position, total: questions.length })} · {t.interview.types[question.type]}</p>
      <h1 ref={heading} tabIndex={-1} className="mt-2 mb-8 text-2xl leading-snug outline-none xl:text-[2.1rem]">
        <span className="mb-3 block font-sans text-lg leading-relaxed font-normal tracking-normal text-balance">{t.interview.says[position - 1]}</span>
        {question.text}
      </h1>

      {!result && (
        <form onSubmit={submit} className="space-y-4">
          <Label htmlFor="answer" className="text-base">{t.interview.answer}</Label>
          <Textarea
            id="answer" value={draft} onChange={e => setDraft(e.target.value)} readOnly={saved || sending}
            aria-describedby="answer-help"
            className="field-sizing-fixed h-56 resize-y bg-card p-4 text-lg leading-relaxed md:text-lg"
          />
          <p id="answer-help" className={`text-sm ${length > ANSWER.max ? 'text-destructive' : 'text-muted-foreground'}`}>
            {length > ANSWER.max
              ? plural(locale, t.form.tooLong, length - ANSWER.max)
              : t.interview.help}
          </p>
          <Button type="submit" className="h-12 px-6 text-base" disabled={sending || length < ANSWER.min || length > ANSWER.max}>
            {sending ? t.interview.reading : problem ? t.interview.retry : t.interview.submit}
          </Button>
        </form>
      )}

      {problem && noticeOpen && (
        <Notice notice={t.notice[problem]} onClose={() => setNoticeOpen(false)}>
          {problem === 'signedOut'
            ? <LinkButton href={`/sign-in?next=/interview/${id}`} className="min-h-12 px-6">{t.notice.signIn}</LinkButton>
            : <Button className="h-12 px-6 text-base" onClick={() => void submit()}>{t.interview.retry}</Button>}
        </Notice>
      )}

      <div aria-live="polite" className="mt-4">
        {problem === 'scoreBusy' && !noticeOpen && <p>{t.notice.scoreBusy.title}. {t.notice.scoreBusy.text}</p>}
        {result && <MarkedAnswer text={draft} score={result.score} tip={result.tip} />}
      </div>

      {result && (
        <div className="mt-8">
          {position < questions.length
            ? <Button className="h-12 px-6 text-base" onClick={next}>{t.interview.next}</Button>
            : <LinkButton href={`/interview/${id}/report`} className="min-h-12 px-6">{t.interview.toReport}</LinkButton>}
        </div>
      )}
      </div>
    </div>
  )
}
