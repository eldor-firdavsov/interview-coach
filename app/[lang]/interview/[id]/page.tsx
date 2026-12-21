import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { InterviewRunner } from '@/components/interview-runner'
import { createServerSupabase, getUser } from '@/lib/db/client-server'
import { getInterview } from '@/lib/db/interviews'
import { currentPosition } from '@/lib/db/types'
import { getI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.interview }
}
// Everything here depends on who is asking, so there is nothing to show before the data arrives.
export const instant = false

export default async function InterviewPage({ params }: PageProps<'/[lang]/interview/[id]'>) {
  const { id } = await params
  const { t } = await getI18n()
  const db = await createServerSupabase()
  // Without a session the database refuses the query instead of returning nothing.
  const interview = (await getUser(db)) && await getInterview(db, id)
  if (!interview) notFound()
  const position = currentPosition(interview)
  if (position === null) redirect(`/interview/${id}/report`)

  return (
    <InterviewRunner
      id={id} questions={interview.questions} startAt={position}
      posting={{ title: interview.jobTitle ?? t.interview.anyJob, company: interview.company }}
    />
  )
}
