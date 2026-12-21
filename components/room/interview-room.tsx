'use client'

import { useMemo, useRef } from 'react'
import { useI18n } from '@/lib/i18n/client'
import seated from './pictures/seated.webp'
import { advance, type Phase, SEATED, targetFor } from './motion'
import { Room } from './room'
import { blankSheet, type Sheet } from './sheet'

type Props = {
  phase: Phase; position: number; total: number
  result?: { score: number; tip: string }
  posting: { title: string; company: string | null }
  className?: string
}

/** The interviewer writes while an answer is being scored, then turns the page around. */
export function InterviewRoom({ phase, position, total, result, posting, className }: Props) {
  const { t } = useI18n()
  const target = targetFor(phase, position, total)
  const now = useRef({ ...SEATED, day: target.day })
  const sheet = useMemo<Sheet>(
    () => ({ ...blankSheet(t.interview, position, total), score: result?.score ?? null, tip: result?.tip ?? '' }),
    [t, position, total, result],
  )
  const onTable = useRef(sheet)

  return (
    <Room
      layout="pane" picture={seated} posting={posting} className={className}
      motion={dt => (now.current = advance(now.current, target, dt))}
      notes={() => {
        // The last page stays on the table until it has been turned back.
        if (now.current.turn === 0 || sheet.score !== null) onTable.current = sheet
        return { sheets: [onTable.current], current: 0 }
      }}
    />
  )
}
