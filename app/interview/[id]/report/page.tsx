import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { LinkButton } from '@/components/link-button'
import { ReportStream } from '@/components/report-stream'
import { ReportRoom } from '@/components/room/report-room'
import { ReportView } from '@/components/report-view'
import { createServerSupabase, getUser } from '@/lib/db/client-server'
import { getInterview } from '@/lib/db/interviews'
import { currentPosition } from '@/lib/db/types'

export const metadata: Metadata = { title: 'Report' }
// Everything here depends on who is asking, so there is nothing to show before the data arrives.
export const instant = false

export default async function ReportPage({ params }: PageProps<'/interview/[id]/report'>) {
  const { id } = await params
  const db = await createServerSupabase()
  // Without a session the database refuses the query instead of returning nothing.
  const user = await getUser(db)
  const interview = user && await getInterview(db, id)
  if (!interview) notFound()
  if (currentPosition(interview) !== null) redirect(`/interview/${id}`)

  return (
    <>
      <ReportRoom questions={interview.questions} posting={{ title: interview.jobTitle ?? 'Your next job', company: interview.company }}>
        <h1 className="text-4xl leading-none md:text-5xl">Report for {interview.jobTitle ?? 'your interview'}</h1>
        {interview.company && <p className="mt-3 text-lg">{interview.company}</p>}
      </ReportRoom>
      <div className="mx-auto w-full max-w-4xl px-5 pt-10 pb-20">
      {interview.report
        ? <ReportView report={interview.report} questions={interview.questions} />
        : <ReportStream id={id} questions={interview.questions} />}
      <div className="mt-12 flex flex-wrap items-center gap-4 border-t border-border pt-8">
        {user.isGuest ? (
          <>
            <p className="w-full max-w-prose text-lg">This report is only on this device for now.</p>
            <LinkButton href={`/sign-in?next=/interview/${id}/report`}>Sign in to save this and track your progress</LinkButton>
          </>
        ) : (
          <>
            <LinkButton href="/interview/new">Start another interview</LinkButton>
            <LinkButton href="/dashboard" variant="outline">See all your interviews</LinkButton>
          </>
        )}
      </div>
      </div>
    </>
  )
}
