'use client'

import { type ReactNode, useMemo, useRef } from 'react'
import { useI18n } from '@/lib/i18n/client'
import { advance, type Phase, SEATED, targetFor } from './motion'
import seated from './pictures/seated.webp'
import { useRoom } from './room'
import { RoomSheet } from './room-sheet'
import type { Posting } from './scene'
import { blankSheet, type Sheet } from './sheet'

type Props = {
  phase: Phase; position: number; total: number
  result?: { score: number; tip: string }
  posting: Posting; children: ReactNode
}

/** The interviewer writes while an answer is being scored, then turns the page around. */
export function InterviewRoom({ phase, position, total, result, posting, children }: Props) {
  const { t } = useI18n()
  const target = targetFor(phase, position, total)
  const now = useRef({ ...SEATED, day: target.day })
  const page = useMemo<Sheet>(
    () => ({ ...blankSheet(t.interview, position, total), score: result?.score ?? null, tip: result?.tip ?? '' }),
    [t, position, total, result],
  )
  const onTable = useRef(page)
  const sheet = useRef<HTMLDivElement>(null)
  useRoom({
    picture: seated, posting, sheet,
    motion: dt => (now.current = advance(now.current, target, dt)),
    notes: () => {
      // The last page stays on the table until it has been turned back.
      if (now.current.turn === 0 || page.score !== null) onTable.current = page
      return { sheets: [onTable.current], current: 0 }
    },
  })
  return <RoomSheet place="dock" sheet={sheet}>{children}</RoomSheet>
}
