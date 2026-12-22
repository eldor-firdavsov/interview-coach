import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { LinkButton } from '@/components/link-button'
import { ReportStream } from '@/components/report-stream'
import { ReportRoom } from '@/components/room/scenes'
import { ReportView } from '@/components/report-view'
import { ShareButton } from '@/components/share-button'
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

  const title = (
    <h1 className="text-lg font-medium tracking-normal text-muted-foreground">
      {interview.jobTitle ? fill(t.report.title, { job: interview.jobTitle }) : t.report.anyTitle}{interview.company && `, ${interview.company}`}
    </h1>
  )
  const actions = user.isGuest ? (
    <div className="space-y-4">
      <p>{t.report.guest}</p>
      <LinkButton href={`/sign-in?next=/interview/${id}/report`}>{t.report.guestLink}</LinkButton>
      <ShareButton />
    </div>
  ) : (
    <div className="flex flex-wrap gap-3">
      <LinkButton href="/interview/new">{t.report.another}</LinkButton>
      <LinkButton href="/dashboard" variant="quiet">{t.report.all}</LinkButton>
      <ShareButton />
    </div>
  )
  const parts = { questions: interview.questions, title, actions }

  return (
    <ReportRoom questions={interview.questions} posting={{ title: interview.jobTitle ?? t.interview.anyJob, company: interview.company }}>
      {interview.report ? <ReportView report={interview.report} {...parts} /> : <ReportStream id={id} {...parts} />}
    </ReportRoom>
  )
}
