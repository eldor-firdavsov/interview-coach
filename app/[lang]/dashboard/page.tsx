import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { LinkButton } from '@/components/link-button'
import { TableBanner } from '@/components/room/scenes'
import type { Sheet } from '@/components/room/sheet'
import { ScoreChart } from '@/components/score-chart'
import { SignOutButton } from '@/components/sign-out-button'
import { createServerSupabase, getUser } from '@/lib/db/client-server'
import { listInterviews } from '@/lib/db/interviews'
import { trend } from '@/lib/db/types'
import { getI18n } from '@/lib/i18n/server'
import { formatDate } from '@/lib/format-date'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.dashboard }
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
    <>
      <TableBanner
        sheets={sheets.length ? sheets : [{ heading: '', outOf: '', score: null, tip: '' }]}
        posting={{ title: t.interview.anyJob, company: null }}
      >
        <h1 className="text-4xl leading-none md:text-6xl">{t.dashboard.title}</h1>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <LinkButton href="/interview/new" className="min-h-12 px-6">{t.dashboard.new}</LinkButton>
          <SignOutButton />
        </div>
      </TableBanner>

      <div className="mx-auto w-full max-w-6xl px-5 pt-12 pb-20 md:px-14">
        {interviews.length === 0 ? (
          <p className="max-w-prose text-2xl leading-snug font-medium">{t.dashboard.empty}</p>
        ) : (
          <>
            <section className="mb-14">
              <h2 className="mb-4 text-2xl">{t.dashboard.trend}</h2>
              {points.length >= 2
                ? <ScoreChart points={points} />
                : <p className="text-lg text-muted-foreground">{t.dashboard.trendSoon}</p>}
            </section>
            <h2 className="mb-6 text-2xl">{t.dashboard.all}</h2>
            <ul className="grid gap-x-7 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {interviews.map(i => {
                const done = i.status === 'completed' && i.overallScore !== null
                return (
                  <li key={i.id} className="odd:-rotate-1 even:rotate-1">
                    <Link
                      href={i.status === 'completed' ? `/interview/${i.id}/report` : `/interview/${i.id}`}
                      className="sheet flex h-full min-h-60 flex-col p-6 shadow-[0_16px_28px_-18px_rgb(6_20_19/.7)] transition-transform duration-300 ease-out hover:-translate-y-2 hover:rotate-1 focus-visible:-translate-y-2"
                    >
                      <span>{formatDate(i.createdAt, locale)}</span>
                      {done
                        ? <span className="mt-3 border-b-2 border-current pb-3 font-heading text-7xl leading-none font-extrabold">{i.overallScore} <span className="font-sans text-base font-semibold">{t.interview.outOf}</span></span>
                        : <span className="mt-auto pt-10 font-semibold underline underline-offset-4">{t.dashboard.continue}</span>}
                      <span className={`text-lg leading-snug font-semibold ${done ? 'mt-4' : 'order-first mb-1'}`}>{i.title}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>
    </>
  )
}
