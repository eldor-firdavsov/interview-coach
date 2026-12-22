import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { LinkButton } from '@/components/link-button'
import { TableRoom } from '@/components/room/scenes'
import type { Sheet } from '@/components/room/sheet'
import { ScoreChart } from '@/components/score-chart'
import { SignOutButton } from '@/components/sign-out-button'
import { createServerSupabase, getUser } from '@/lib/db/client-server'
import { listInterviews } from '@/lib/db/interviews'
import { trend } from '@/lib/db/types'
import { getI18n } from '@/lib/i18n/server'
import { formatDate } from '@/lib/format-date'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.dashboard, robots: { index: false } }
}
// Everything here depends on who is asking, so there is nothing to show before the data arrives.
export const instant = false

export default async function DashboardPage() {
  const { locale, t } = await getI18n()
  const db = await createServerSupabase()
  const user = await getUser(db)
  if (!user || user.isGuest) redirect('/sign-in?next=/dashboard')
  const interviews = await listInterviews(db, t.dashboard.untitled)
  const points = trend(interviews)

  // The table shows the latest finished interviews, or one clean page before the first.
  const sheets: Sheet[] = interviews.filter(i => i.status === 'completed').slice(0, 5).reverse()
    .map(i => ({ heading: formatDate(i.createdAt, locale), outOf: t.interview.outOf, score: i.overallScore, tip: i.title }))

  return (
    <TableRoom
      sheets={sheets.length ? sheets : [{ heading: '', outOf: '', score: null, tip: '' }]}
      posting={{ title: t.interview.anyJob, company: null }}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-5">
        <h1 className="text-4xl leading-none md:text-5xl">{t.dashboard.title}</h1>
        <div className="flex flex-wrap items-center gap-3">
          <LinkButton href="/interview/new">{t.dashboard.new}</LinkButton>
          <SignOutButton />
        </div>
      </div>
      {interviews.length === 0 ? (
        <p className="mt-10 max-w-prose text-2xl leading-snug font-medium">{t.dashboard.empty}</p>
      ) : (
        <>
          <section className="mt-12">
            <h2 className="mb-4 text-[1.375rem]">{t.dashboard.trend}</h2>
            {points.length >= 2
              ? <ScoreChart points={points} />
              : <p className="text-lg text-muted-foreground">{t.dashboard.trendSoon}</p>}
          </section>
          <h2 className="mt-12 mb-1 text-[1.375rem]">{t.dashboard.all}</h2>
          <ul className="divide-y divide-border">
            {interviews.map(i => {
              const done = i.status === 'completed' && i.overallScore !== null
              return (
                <li key={i.id}>
                  <Link
                    href={i.status === 'completed' ? `/interview/${i.id}/report` : `/interview/${i.id}`}
                    className="group -mx-3 flex min-h-20 items-center gap-4 rounded-2xl px-3 py-3 hover:bg-foreground/5"
                  >
                    <span className="w-14 shrink-0 text-[2.75rem] leading-none font-bold tracking-tighter tabular-nums">
                      {done ? <>{i.overallScore}<span className="sr-only"> {t.interview.outOf}</span></> : <span aria-hidden className="block size-9 rounded-full border-4 border-marker" />}
                    </span>
                    <span className="flex-1">
                      <span className="block text-lg leading-snug font-semibold">{i.title}</span>
                      <span className="mt-0.5 block text-muted-foreground">
                        {formatDate(i.createdAt, locale)}{!done && <span className="ml-3 font-semibold text-primary">{t.dashboard.continue}</span>}
                      </span>
                    </span>
                    <svg aria-hidden viewBox="0 0 6 10" className="w-2 shrink-0 fill-none stroke-muted-foreground stroke-2 transition-transform duration-300 group-hover:translate-x-1"><path d="m1 1 4 4-4 4" /></svg>
                  </Link>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </TableRoom>
  )
}
