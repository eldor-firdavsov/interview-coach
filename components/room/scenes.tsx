'use client'

import { type ReactNode, useMemo, useRef, useState } from 'react'
import { StartForm } from '@/components/start-form'
import type { RoleLevel } from '@/lib/ai/schemas'
import type { InterviewQuestion } from '@/lib/db/types'
import { useI18n } from '@/lib/i18n/client'
import type { Sample } from '@/lib/samples'
import { arrival, clamp, mix, nightVisit, readingBack, SEATED, takeSeat } from './motion'
import morning from './pictures/morning.webp'
import night from './pictures/night.webp'
import seated from './pictures/seated.webp'
import { Room } from './room'
import { RoomSplit } from './room-split'
import { blankSheet, type Sheet, sheetsFor } from './sheet'

const FILL = 'absolute inset-0'

/** Choosing a job: you walk in, sit down once there is a posting, and wait while the questions are written. */
export function StartRoom({ samples, children }: { samples: Sample[]; children: ReactNode }) {
  const { t } = useI18n()
  const [form, setForm] = useState<{ ready: boolean; level: RoleLevel; busy: boolean }>({ ready: false, level: 'mid', busy: false })
  const now = useRef({ ...SEATED, shot: 0, day: 0, sit: 0 })
  const sheet = useMemo<Sheet>(() => ({ ...blankSheet(t.interview, 1, 5), score: null, tip: '' }), [t])
  return (
    <RoomSplit room={
      <Room
        layout="pane" picture={seated} posting={{ title: t.interview.anyJob, company: null }} className={FILL}
        motion={dt => (now.current = takeSeat(now.current, form, dt))}
        notes={() => ({ sheets: [sheet], current: 0 })}
      />
    }>
      {children}
      <StartForm samples={samples} onChange={setForm} />
    </RoomSplit>
  )
}

/** Signing in: evening falls and saved notes are laid out on the table. */
export function SavedRoom({ questions, children }: { questions: InterviewQuestion[]; children: ReactNode }) {
  const { t } = useI18n()
  const sheets = useMemo(() => sheetsFor(t.interview, questions), [t, questions])
  const time = useRef(0)
  return (
    <RoomSplit className="max-w-xl lg:max-w-2xl" room={
      <Room
        layout="pane" picture={night} posting={{ title: t.interview.anyJob, company: null }} className={FILL}
        motion={dt => readingBack(time.current += dt)}
        notes={() => ({ sheets, current: 2 })}
      />
    }>
      {children}
    </RoomSplit>
  )
}

/** Pages with nothing to do: the room is empty and it is late, or it is an ordinary morning. */
export function QuietRoom({ late = false, children }: { late?: boolean; children: ReactNode }) {
  const { t } = useI18n()
  const sheet = useMemo<Sheet>(() => ({ ...blankSheet(t.interview, 1, 5), score: null, tip: '' }), [t])
  const time = useRef(0)
  return (
    <RoomSplit room={
      <Room
        layout="pane" picture={late ? night : morning} posting={{ title: t.interview.anyJob, company: null }} className={FILL}
        motion={dt => (late ? nightVisit : arrival)(time.current += dt)}
        notes={() => ({ sheets: [sheet], current: 0 })}
      />
    }>
      {children}
    </RoomSplit>
  )
}

/** A wide view of the table at night, with these pages laid out one by one. */
export function TableBanner({ sheets, posting, children }: {
  sheets: Sheet[]; posting: { title: string; company: string | null }; children: ReactNode
}) {
  const spread = useRef(0)
  return (
    <div className="relative bg-room text-white">
      <Room
        layout="pane" picture={night} posting={posting} className="relative h-[36svh] min-h-64 lg:ml-[30%] lg:h-[62svh] lg:max-h-[40rem]"
        motion={dt => {
          spread.current = clamp(spread.current + dt / 2.4)
          return { ...SEATED, shot: 4, day: mix(3.4, 4, spread.current), write: 1, turn: 1, fan: clamp(spread.current * 2 - 1) }
        }}
        notes={() => ({ sheets, current: Math.floor(sheets.length / 2) })}
      />
      <div className="px-5 py-7 md:px-14 lg:absolute lg:inset-y-0 lg:left-0 lg:flex lg:w-[42%] lg:flex-col lg:justify-center lg:bg-linear-to-r lg:from-room lg:from-73% lg:to-transparent lg:pr-24">
        {children}
      </div>
    </div>
  )
}
