import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { LinkButton } from '@/components/link-button'
import { ReportStream } from '@/components/report-stream'
import { ReportRoom } from '@/components/room/report-room'
import { ReportView } from '@/components/report-view'
import { createServerSupabase, getUser } from '@/lib/db/client-server'
import { getInterview } from '@/lib/db/interviews'
import { currentPosition } from '@/lib/db/types'
import { getI18n } from '@/lib/i18n/server'
import { fill } from '@/lib/i18n/text'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.report }
}
// Everything here depends on who is asking, so there is nothing to show before the data arrives.
export const instant = false

export default async function ReportPage({ params }: PageProps<'/[lang]/interview/[id]/report'>) {
  const { id } = await params
  const { t } = await getI18n()
  const db = await createServerSupabase()
  // Without a session the database refuses the query instead of returning nothing.
  const user = await getUser(db)
  const interview = user && await getInterview(db, id)
  if (!interview) notFound()
  if (currentPosition(interview) !== null) redirect(`/interview/${id}`)

  return (
    <>
      <ReportRoom questions={interview.questions} posting={{ title: interview.jobTitle ?? t.interview.anyJob, company: interview.company }}>
        <h1 className="text-4xl leading-none md:text-5xl">
          {interview.jobTitle ? fill(t.report.title, { job: interview.jobTitle }) : t.report.anyTitle}
        </h1>
        {interview.company && <p className="mt-3 text-lg">{interview.company}</p>}
      </ReportRoom>
      <div className="mx-auto w-full max-w-4xl px-5 pt-10 pb-20">
      {interview.report
        ? <ReportView report={interview.report} questions={interview.questions} />
        : <ReportStream id={id} questions={interview.questions} />}
      <div className="mt-12 flex flex-wrap items-center gap-4 border-t border-border pt-8">
        {user.isGuest ? (
          <>
            <p className="w-full max-w-prose text-lg">{t.report.guest}</p>
            <LinkButton href={`/sign-in?next=/interview/${id}/report`}>{t.report.guestLink}</LinkButton>
          </>
        ) : (
          <>
            <LinkButton href="/interview/new">{t.report.another}</LinkButton>
            <LinkButton href="/dashboard" variant="outline">{t.report.all}</LinkButton>
          </>
        )}
      </div>
      </div>
    </>
  )
}
