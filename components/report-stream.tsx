'use client'

import Link from 'next/link'
import { useCallback, useEffect, useReducer, useRef } from 'react'
import { ReportView } from '@/components/report-view'
import { Button } from '@/components/ui/button'
import type { ReportEvent } from '@/lib/ai/coach'
import type { InterviewQuestion } from '@/lib/db/types'
import { useI18n } from '@/lib/i18n/client'
import { reduceReport, START } from '@/lib/report-state'

export function ReportStream({ id, questions }: { id: string; questions: InterviewQuestion[] }) {
  const { t } = useI18n()
  const [state, dispatch] = useReducer(reduceReport, START)
  const started = useRef(false)

  const run = useCallback(async () => {
    dispatch({ type: 'reset' })
    let finished = false
    const handle = (line: string) => {
      if (!line) return
      const event = JSON.parse(line) as ReportEvent
      finished ||= event.type === 'done' || event.type === 'error'
      dispatch(event)
    }
    try {
      const res = await fetch(`/api/interviews/${id}/report`, { method: 'POST' })
      if (!res.ok || !res.body) throw new Error(`Report request failed: ${res.status}`)
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
      let buffer = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const lines = (buffer + value).split('\n')
        buffer = lines.pop()!
        lines.forEach(handle)
      }
    } catch (error) {
      console.error(error)
    }
    if (!finished) dispatch({ type: 'error' })
  }, [id])

  useEffect(() => {
    if (started.current) return // React runs effects twice in development.
    started.current = true
    void run()
  }, [run])

  return (
    <>
      <p role="status" className="sr-only">
        {state.status === 'streaming' ? t.report.writing : state.status === 'done' ? t.report.ready : ''}
      </p>
      {state.status === 'error' && (
        <div role="alert" className="mb-10 border-l-4 border-correction bg-card p-5">
          <p className="mb-4">{t.report.failed}</p>
          <div className="flex flex-wrap items-center gap-4">
            <Button className="h-11 px-5 text-base" onClick={run}>{t.interview.retry}</Button>
            <Link href="/example" className="font-medium text-primary underline">{t.report.seeExample}</Link>
          </div>
        </div>
      )}
      <ReportView report={state.status === 'error' ? {} : state.report} questions={questions} streaming={state.status === 'streaming'} />
    </>
  )
}
