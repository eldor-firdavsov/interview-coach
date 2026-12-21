'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { LinkButton } from '@/components/link-button'
import { MarkedAnswer } from '@/components/marked-answer'
import { InterviewRoom } from '@/components/room/interview-room'
import type { Phase } from '@/components/room/motion'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { InterviewQuestion } from '@/lib/db/types'
import { ANSWER, textLength } from '@/lib/limits'
import { TYPE_LABEL } from './labels'

type Props = {
  id: string; questions: InterviewQuestion[]; startAt: number
  posting: { title: string; company: string | null }
}

export function InterviewRunner({ id, questions, startAt, posting }: Props) {
  const [position, setPosition] = useState(startAt)
  const question = questions[position - 1]
  const [draft, setDraft] = useState(question.answer?.text ?? '')
  // Once saved, the text can't change, so a retry sends exactly what was stored.
  const [saved, setSaved] = useState(question.answer !== null)
  const [result, setResult] = useState<{ score: number; tip: string }>()
  const [sending, setSending] = useState(false)
  const [problem, setProblem] = useState<'scoring_failed' | 'signed_out' | 'offline' | 'failed' | undefined>(question.answer ? 'scoring_failed' : undefined)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => { if (position !== startAt) heading.current?.focus() }, [position, startAt])

  async function submit(event?: FormEvent) {
    event?.preventDefault()
    setSending(true)
    setProblem(undefined)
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
        setProblem('scoring_failed')
      } else if (body.error === 'out_of_order') {
        return location.reload() // This interview moved on in another tab.
      } else {
        setProblem(res.status === 401 || res.status === 404 ? 'signed_out' : 'failed')
      }
    } catch {
      setProblem('offline')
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
      <p className="font-medium text-muted-foreground">Question {position} of {questions.length} · {TYPE_LABEL[question.type]}</p>
      <h1 ref={heading} tabIndex={-1} className="mt-2 mb-8 text-2xl leading-snug outline-none xl:text-[2.1rem]">
        {question.text}
      </h1>

      {!result && (
        <form onSubmit={submit} className="space-y-4">
          <Label htmlFor="answer" className="text-base">Your answer</Label>
          <Textarea
            id="answer" value={draft} onChange={e => setDraft(e.target.value)} readOnly={saved || sending}
            aria-describedby="answer-help"
            className="field-sizing-fixed h-56 resize-y bg-card p-4 text-lg leading-relaxed md:text-lg"
          />
          <p id="answer-help" className={`text-sm ${length > ANSWER.max ? 'text-destructive' : 'text-muted-foreground'}`}>
            {length > ANSWER.max
              ? `${(length - ANSWER.max).toLocaleString('en')} characters too long`
              : "Answer as you would out loud. You can't edit it after submitting."}
          </p>
          <Button type="submit" className="h-12 px-6 text-base" disabled={sending || length < ANSWER.min || length > ANSWER.max}>
            {sending ? 'Reading your answer…' : problem ? 'Try again' : 'Submit answer'}
          </Button>
        </form>
      )}

      <div aria-live="polite" className="mt-4">
        {problem === 'scoring_failed' && <p>Your answer is saved. Scoring is busy right now, so try again in a moment.</p>}
        {problem === 'offline' && <p className="text-destructive">Your answer didn&apos;t send. Check your connection and try again.</p>}
        {problem === 'failed' && <p className="text-destructive">Something went wrong on our side. Your answer is still here, so try again.</p>}
        {problem === 'signed_out' && (
          <p className="text-destructive">
            This browser is no longer signed in to this interview. Copy your answer, then <Link href={`/sign-in?next=/interview/${id}`} className="font-semibold underline">sign in</Link> if it&apos;s saved to your account.
          </p>
        )}
        {result && <MarkedAnswer text={draft} score={result.score} tip={result.tip} />}
      </div>

      {result && (
        <div className="mt-8">
          {position < questions.length
            ? <Button className="h-12 px-6 text-base" onClick={next}>Next question</Button>
            : <LinkButton href={`/interview/${id}/report`} className="h-12 px-6">See your report</LinkButton>}
        </div>
      )}
      </div>
    </div>
  )
}
