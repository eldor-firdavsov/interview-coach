import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { InterviewRunner } from '@/components/interview-runner'
import { createServerSupabase } from '@/lib/db/client-server'
import { getInterview } from '@/lib/db/interviews'
import { currentPosition } from '@/lib/db/types'

export const metadata: Metadata = { title: 'Interview' }
// Everything here depends on who is asking, so there is nothing to show before the data arrives.
export const instant = false

export default async function InterviewPage({ params }: PageProps<'/interview/[id]'>) {
  const { id } = await params
  const interview = await getInterview(await createServerSupabase(), id)
  if (!interview) notFound()
  const position = currentPosition(interview)
  if (position === null) redirect(`/interview/${id}/report`)

  return (
    <div className="mx-auto w-full max-w-4xl px-5 pt-8 pb-20">
      <InterviewRunner id={id} questions={interview.questions} startAt={position} />
    </div>
  )
}
