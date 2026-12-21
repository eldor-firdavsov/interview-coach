'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { LinkButton } from '@/components/link-button'
import { MarkedAnswer } from '@/components/marked-answer'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { InterviewQuestion } from '@/lib/db/types'
import { ANSWER } from '@/lib/limits'
import { TYPE_LABEL } from './labels'

type Props = { id: string; questions: InterviewQuestion[]; startAt: number }

export function InterviewRunner({ id, questions, startAt }: Props) {
  const [position, setPosition] = useState(startAt)
  const question = questions[position - 1]
  const [draft, setDraft] = useState(question.answer?.text ?? '')
  // Once saved, the text can't change, so a retry sends exactly what was stored.
  const [saved, setSaved] = useState(question.answer !== null)
  const [result, setResult] = useState<{ score: number; tip: string }>()
  const [sending, setSending] = useState(false)
  const [problem, setProblem] = useState<'scoring_failed' | 'failed' | undefined>(question.answer ? 'scoring_failed' : undefined)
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
        setResult(body)
      } else if (body.error === 'scoring_failed') {
        setSaved(true)
        setProblem('scoring_failed')
      } else {
        setProblem('failed')
      }
    } catch {
      setProblem('failed')
    }
    setSending(false)
  }

  function next() {
    setPosition(position + 1)
    setDraft('')
    setSaved(false)
    setResult(undefined)
  }

  const length = draft.trim().length
  return (
    <div>
      <div aria-hidden className="mb-6 flex gap-1.5">
        {questions.map(q => (
          <span key={q.id} className={`h-1.5 flex-1 ${q.position < position || (q.position === position && result) ? 'bg-primary' : 'bg-border'}`} />
        ))}
      </div>
      <p className="font-medium text-muted-foreground">Question {position} of {questions.length} · {TYPE_LABEL[question.type]}</p>
      <h1 ref={heading} tabIndex={-1} className="mt-2 mb-8 text-2xl leading-snug font-bold tracking-tight outline-none sm:text-3xl">
        {question.text}
      </h1>

      {!result && (
        <form onSubmit={submit} className="space-y-4">
          <Label htmlFor="answer" className="text-base">Your answer</Label>
          <Textarea
            id="answer" value={draft} onChange={e => setDraft(e.target.value)} readOnly={saved || sending}
            aria-describedby="answer-help"
            className="field-sizing-fixed h-64 resize-y bg-card p-4 font-serif text-lg leading-relaxed md:text-lg"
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
        {problem === 'failed' && <p className="text-destructive">Your answer didn&apos;t send. Check your connection and try again.</p>}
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
  )
}
