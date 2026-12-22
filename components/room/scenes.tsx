'use client'

import { type ReactNode, useMemo, useRef, useState } from 'react'
import { StartForm, type StartState } from '@/components/start-form'
import type { InterviewQuestion } from '@/lib/db/types'
import { useI18n } from '@/lib/i18n/client'
import type { Sample } from '@/lib/samples'
import { arrival, blend, clamp, mix, nightVisit, readingBack, readingReport, SEATED, takeSeat } from './motion'
import morning from './pictures/morning.webp'
import night from './pictures/night.webp'
import seated from './pictures/seated.webp'
import { useRoom } from './room'
import { RoomSheet } from './room-sheet'
import type { Posting } from './scene'
import { blankSheet, type Sheet, sheetsFor } from './sheet'

const useCleanPage = () => {
  const { t } = useI18n()
  return useMemo<Sheet[]>(() => [{ ...blankSheet(t.interview, 1, 5), score: null, tip: '' }], [t])
}

/** Choosing a job: you walk in, sit down once there is a posting, and wait while the questions are written. */
export function StartRoom({ samples, children }: { samples: Sample[]; children: ReactNode }) {
  const { t } = useI18n()
  const [form, setForm] = useState<StartState>({ ready: false, level: 'mid', busy: false })
  const now = useRef({ ...SEATED, shot: 0, day: 0, sit: 0 })
  const sheet = useRef<HTMLDivElement>(null)
  const sheets = useCleanPage()
  useRoom({
    picture: seated, posting: { title: t.interview.anyJob, company: null }, sheet,
    motion: dt => (now.current = takeSeat(now.current, form, dt)),
    notes: () => ({ sheets, current: 0 }),
  })
  return (
    <RoomSheet place="side" sheet={sheet}>
      {children}
      <StartForm samples={samples} onChange={setForm} />
    </RoomSheet>
  )
}

/** Signing in: evening falls and saved notes are laid out on the table. */
export function SavedRoom({ questions, children }: { questions: InterviewQuestion[]; children: ReactNode }) {
  const { t } = useI18n()
  const sheets = useMemo(() => sheetsFor(t.interview, questions), [t, questions])
  const time = useRef(0)
  const sheet = useRef<HTMLDivElement>(null)
  useRoom({
    picture: night, posting: { title: t.interview.anyJob, company: null }, sheet,
    motion: dt => readingBack(time.current += dt),
    notes: () => ({ sheets, current: 2 }),
  })
  return <RoomSheet place="side" sheet={sheet} className="max-w-[500px]">{children}</RoomSheet>
}

/** Pages with nothing to do: the room is empty and it is late, or it is an ordinary morning. */
export function QuietRoom({ late = false, children }: { late?: boolean; children: ReactNode }) {
  const { t } = useI18n()
  const time = useRef(0)
  const sheet = useRef<HTMLDivElement>(null)
  const sheets = useCleanPage()
  useRoom({
    picture: late ? night : morning, posting: { title: t.interview.anyJob, company: null }, sheet,
    motion: dt => (late ? nightVisit : arrival)(time.current += dt),
    notes: () => ({ sheets, current: 0 }),
  })
  return <RoomSheet place={late ? 'side' : 'page'} sheet={sheet} className={late ? 'max-w-[540px]' : 'max-w-[780px]'}>{children}</RoomSheet>
}

/** How far a page is scrolled toward its papers. */
const towardPapers = () => clamp(scrollY / (innerHeight * 0.42))

/** The table at night, with these pages laid out one by one above what there is to read. With `papers`, reading on turns the view down to the table they lie on. */
export function TableRoom({ sheets, posting, papers = false, children }: { sheets: Sheet[]; posting: Posting; papers?: boolean; children: ReactNode }) {
  const spread = useRef(0)
  const sheet = useRef<HTMLDivElement>(null)
  useRoom({
    picture: night, posting, sheet,
    motion: dt => {
      spread.current = clamp(spread.current + dt / 2.4)
      const laid = { ...SEATED, shot: 4, day: mix(3.4, 4, spread.current), write: 1, turn: 1, fan: clamp(spread.current * 2 - 1) }
      return papers ? blend(laid, readingReport(towardPapers()), clamp(towardPapers() * 4)) : laid
    },
    lookDown: papers ? towardPapers : undefined,
    notes: () => ({ sheets, current: Math.floor(sheets.length / 2) }),
  })
  return <RoomSheet place={papers ? 'table' : 'page'} sheet={sheet}>{children}</RoomSheet>
}

/** A report: every page of notes from that interview. */
export function ReportRoom({ questions, posting, children }: { questions: InterviewQuestion[]; posting: Posting; children: ReactNode }) {
  const { t } = useI18n()
  const sheets = useMemo(() => sheetsFor(t.interview, questions), [t, questions])
  return <TableRoom sheets={sheets} posting={posting} papers>{children}</TableRoom>
}
