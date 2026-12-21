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
  return { title: (await getI18n()).t.meta.signIn }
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
          <h1 className="text-4xl leading-none md:text-5xl">{t.lostTitle}</h1>
          <p className="mt-5 mb-7 max-w-prose text-lg text-muted-foreground">{t.lostText}</p>
          <div><LinkButton href="/dashboard">{t.lostLink}</LinkButton></div>
        </SavedRoom>
      )
    }
    if (params.merge !== 'failed') redirect(next)
    return (
      <SavedRoom questions={questions}>
        <h1 className="text-4xl leading-none md:text-5xl">{t.moveTitle}</h1>
        <p className="mt-5 mb-7 max-w-prose text-lg text-muted-foreground">{t.moveText}</p>
        <form action={retryMerge} className="max-w-md"><Button type="submit" className="h-12 w-full text-base">{t.move}</Button></form>
      </SavedRoom>
    )
  }

  return (
    <SavedRoom questions={questions}>
      <h1 className="text-4xl leading-none md:text-6xl">{t.title}</h1>
      <p className="mt-5 mb-8 max-w-prose text-lg text-muted-foreground">
        {t.text} {user?.isGuest && t.guest}
      </p>
      <div className="max-w-md"><SignInForm next={next} unfinished={params.error !== undefined} /></div>
    </SavedRoom>
  )
}
