import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { LinkButton } from '@/components/link-button'
import { ScoreChart } from '@/components/score-chart'
import { ScoreStrip } from '@/components/score-strip'
import { SignOutButton } from '@/components/sign-out-button'
import { createServerSupabase, getUser } from '@/lib/db/client-server'
import { listInterviews } from '@/lib/db/interviews'
import { trend } from '@/lib/db/types'
import { formatDate } from '@/lib/format-date'

export const metadata: Metadata = { title: 'Your interviews' }
// Everything here depends on who is asking, so there is nothing to show before the data arrives.
export const instant = false

export default async function DashboardPage() {
  const db = await createServerSupabase()
  const user = await getUser(db)
  if (!user || user.isGuest) redirect('/sign-in?next=/dashboard')
  const interviews = await listInterviews(db)
  const points = trend(interviews)

  return (
    <div className="mx-auto w-full max-w-4xl px-5 pt-8 pb-20">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Your interviews</h1>
        <div className="flex gap-3">
          <LinkButton href="/interview/new">New interview</LinkButton>
          <SignOutButton />
        </div>
      </div>

      {interviews.length === 0 ? (
        <p className="max-w-prose border-l-4 border-marker bg-card p-5 text-lg">
          Nothing here yet. Paste a job description to start your first interview.
        </p>
      ) : (
        <>
          <section className="mb-12">
            <h2 className="mb-4 text-xl font-bold tracking-tight">Score over time</h2>
            {points.length >= 2
              ? <ScoreChart points={points} />
              : <p className="text-muted-foreground">Finish two interviews to see your trend.</p>}
          </section>
          <h2 className="mb-2 text-xl font-bold tracking-tight">All interviews</h2>
          <ul className="divide-y divide-border">
            {interviews.map(i => {
              const done = i.status === 'completed'
              return (
                <li key={i.id}>
                  <Link href={done ? `/interview/${i.id}/report` : `/interview/${i.id}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4 hover:bg-secondary/60">
                    <span>
                      <span className="block text-lg font-semibold">{i.title}</span>
                      <span className="text-muted-foreground">{formatDate(i.createdAt)}</span>
                    </span>
                    {done && i.overallScore !== null
                      ? <ScoreStrip score={i.overallScore} />
                      : <span className="font-medium text-primary underline">Continue interview</span>}
                  </Link>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}
