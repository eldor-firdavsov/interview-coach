import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LinkButton } from '@/components/link-button'
import { SignInForm } from '@/components/sign-in-form'
import { Button } from '@/components/ui/button'
import { retryMerge } from '@/lib/auth/actions'
import { safeNext } from '@/lib/auth/safe-next'
import { createServerSupabase, getUser } from '@/lib/db/client-server'
import { getI18n } from '@/lib/i18n/server'


export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.signIn }
}
// Everything here depends on who is asking, so there is nothing to show before the data arrives.
export const instant = false

export default async function SignInPage({ searchParams }: PageProps<'/[lang]/sign-in'>) {
  const t = (await getI18n()).t.signIn
  const params = await searchParams
  const next = safeNext(typeof params.next === 'string' ? params.next : null)
  const user = await getUser(await createServerSupabase())

  if (user && !user.isGuest) {
    if (params.merge === 'expired') {
      return (
        <div className="mx-auto w-full max-w-md px-5 pt-8 pb-20">
          <h1 className="text-3xl">{t.lostTitle}</h1>
          <p className="mt-3 mb-6 text-lg text-muted-foreground">{t.lostText}</p>
          <LinkButton href="/dashboard">{t.lostLink}</LinkButton>
        </div>
      )
    }
    if (params.merge !== 'failed') redirect(next)
    return (
      <div className="mx-auto w-full max-w-md px-5 pt-8 pb-20">
        <h1 className="text-3xl">{t.moveTitle}</h1>
        <p className="mt-3 mb-6 text-lg text-muted-foreground">{t.moveText}</p>
        <form action={retryMerge}><Button type="submit" className="h-12 w-full text-base">{t.move}</Button></form>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-md px-5 pt-8 pb-20">
      <h1 className="text-3xl">{t.title}</h1>
      <p className="mt-3 mb-8 text-lg text-muted-foreground">
        {t.text} {user?.isGuest && t.guest}
      </p>
      {params.error && (
        <p role="alert" className="mb-6 border-l-4 border-correction bg-card p-4">
          {t.error}
        </p>
      )}
      <SignInForm next={next} />
    </div>
  )
}
