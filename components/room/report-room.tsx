'use client'

import { type ReactNode, useMemo, useRef } from 'react'
import type { InterviewQuestion } from '@/lib/db/types'
import { useI18n } from '@/lib/i18n/client'
import night from './pictures/night.webp'
import { clamp, REPORT } from './motion'
import { Room } from './room'
import { sheetsFor } from './sheet'

type Props = { questions: InterviewQuestion[]; posting: { title: string; company: string | null }; children: ReactNode }

/** The top of a report: every page of notes laid out on the table at night. */
export function ReportRoom({ questions, posting, children }: Props) {
  const { t } = useI18n()
  const sheets = useMemo(() => sheetsFor(t.interview, questions), [t, questions])
  const spread = useRef(0)
  return (
    <div className="relative bg-room text-white">
      <Room
        layout="pane" picture={night} posting={posting} className="relative h-[36svh] min-h-64 lg:ml-[30%] lg:h-[62svh] lg:max-h-[40rem]"
        motion={dt => {
          spread.current = clamp(spread.current + dt / 2.4)
          return { ...REPORT, fan: clamp(spread.current * 2 - 1) }
        }}
        notes={() => ({ sheets, current: Math.floor(sheets.length / 2) })}
      />
      <div className="px-5 py-7 lg:absolute lg:inset-y-0 lg:left-0 lg:flex lg:w-[42%] lg:flex-col lg:justify-center lg:bg-linear-to-r lg:from-room lg:from-73% lg:to-transparent lg:pr-24 lg:pl-14">
        {children}
      </div>
    </div>
  )
}
