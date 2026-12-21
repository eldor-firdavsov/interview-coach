'use client'

import Link from 'next/link'
import { type ReactNode, useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { Notice } from '@/components/notice'
import { ReportView } from '@/components/report-view'
import { Button } from '@/components/ui/button'
import type { ReportEvent } from '@/lib/ai/coach'
import type { InterviewQuestion } from '@/lib/db/types'
import { useI18n } from '@/lib/i18n/client'
import { reduceReport, START } from '@/lib/report-state'

export function ReportStream({ id, questions, title, actions }: { id: string; questions: InterviewQuestion[]; title: ReactNode; actions: ReactNode }) {
  const { t } = useI18n()
  const [state, dispatch] = useReducer(reduceReport, START)
  const started = useRef(false)

  const [noticeRead, setNoticeRead] = useState(false)

  const run = useCallback(async () => {
    setNoticeRead(false)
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
        <>
          {!noticeRead && (
            <Notice notice={t.notice.reportFailed} onClose={() => setNoticeRead(true)}>
              <Button onClick={run}>{t.interview.retry}</Button>
            </Notice>
          )}
          <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <p className="w-full text-2xl font-medium">{t.notice.reportFailed.title}</p>
            <Button onClick={run}>{t.interview.retry}</Button>
            <Link href="/example" className="plain">{t.notice.seeExample}</Link>
          </div>
        </>
      )}
      <ReportView report={state.status === 'error' ? {} : state.report} questions={questions} streaming={state.status === 'streaming'} title={title} actions={actions} />
    </>
  )
}
