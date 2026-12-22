import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LinkButton } from '@/components/link-button'
import { SavedRoom } from '@/components/room/scenes'
import { SignInForm } from '@/components/sign-in-form'
import { Button } from '@/components/ui/button'
import { retryMerge } from '@/lib/auth/actions'
import { safeNext } from '@/lib/auth/safe-next'
import { createServerSupabase, getUser } from '@/lib/db/client-server'
import { EXAMPLES } from '@/lib/example-report'
import { getI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.signIn, robots: { index: false } }
}
// Everything here depends on who is asking, so there is nothing to show before the data arrives.
export const instant = false

export default async function SignInPage({ searchParams }: PageProps<'/[lang]/sign-in'>) {
  const { locale, t: { signIn: t } } = await getI18n()
  const { questions } = EXAMPLES[locale]
  const params = await searchParams
  const next = safeNext(typeof params.next === 'string' ? params.next : null)
  const user = await getUser(await createServerSupabase())

  if (user && !user.isGuest) {
    if (params.merge === 'expired') {
      return (
        <SavedRoom questions={questions}>
          <h1 className="text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.08]">{t.lostTitle}</h1>
          <p className="mt-3 mb-6 text-lg text-muted-foreground">{t.lostText}</p>
          <div><LinkButton href="/dashboard">{t.lostLink}</LinkButton></div>
        </SavedRoom>
      )
    }
    if (params.merge !== 'failed') redirect(next)
    return (
      <SavedRoom questions={questions}>
        <h1 className="text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.08]">{t.moveTitle}</h1>
        <p className="mt-3 mb-6 text-lg text-muted-foreground">{t.moveText}</p>
        <form action={retryMerge}><Button type="submit" className="w-full">{t.move}</Button></form>
      </SavedRoom>
    )
  }

  return (
    <SavedRoom questions={questions}>
      <h1 className="text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.08]">{t.title}</h1>
      <p className="mt-3 mb-6 text-lg text-muted-foreground">
        {t.text} {user?.isGuest && t.guest}
      </p>
      <SignInForm next={next} unfinished={params.error !== undefined} />
    </SavedRoom>
  )
}
