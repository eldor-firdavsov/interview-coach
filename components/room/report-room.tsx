'use client'

import { type ReactNode, useMemo } from 'react'
import type { InterviewQuestion } from '@/lib/db/types'
import { useI18n } from '@/lib/i18n/client'
import { TableBanner } from './scenes'
import { sheetsFor } from './sheet'

type Props = { questions: InterviewQuestion[]; posting: { title: string; company: string | null }; children: ReactNode }

/** The top of a report: every page of notes laid out on the table at night. */
export function ReportRoom({ questions, posting, children }: Props) {
  const { t } = useI18n()
  const sheets = useMemo(() => sheetsFor(t.interview, questions), [t, questions])
  return <TableBanner sheets={sheets} posting={posting}>{children}</TableBanner>
}
