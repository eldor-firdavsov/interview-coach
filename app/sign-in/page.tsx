import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LinkButton } from '@/components/link-button'
import { SignInForm } from '@/components/sign-in-form'
import { Button } from '@/components/ui/button'
import { safeNext } from '@/lib/auth/safe-next'
import { createServerSupabase, getUser } from '@/lib/db/client-server'
import { retryMerge } from './actions'

export const metadata: Metadata = { title: 'Sign in' }
// Everything here depends on who is asking, so there is nothing to show before the data arrives.
export const instant = false

export default async function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
  const params = await searchParams
  const next = safeNext(typeof params.next === 'string' ? params.next : null)
  const user = await getUser(await createServerSupabase())

  if (user && !user.isGuest) {
    if (params.merge === 'expired') {
      return (
        <div className="mx-auto w-full max-w-md px-5 pt-8 pb-20">
          <h1 className="text-3xl font-bold tracking-tight">Your guest interviews couldn&apos;t be moved</h1>
          <p className="mt-3 mb-6 text-lg text-muted-foreground">Too much time passed after you signed in, so this browser can no longer prove they were yours. New interviews are saved to your account.</p>
          <LinkButton href="/dashboard">Go to your interviews</LinkButton>
        </div>
      )
    }
    if (params.merge !== 'failed') redirect(next)
    return (
      <div className="mx-auto w-full max-w-md px-5 pt-8 pb-20">
        <h1 className="text-3xl font-bold tracking-tight">You&apos;re signed in, but one step is left</h1>
        <p className="mt-3 mb-6 text-lg text-muted-foreground">Your guest interviews are safe, but they couldn&apos;t be moved into your account yet.</p>
        <form action={retryMerge}><Button type="submit" className="h-12 w-full text-base">Move my interviews</Button></form>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-md px-5 pt-8 pb-20">
      <h1 className="text-3xl font-bold tracking-tight">Sign in to keep your interviews</h1>
      <p className="mt-3 mb-8 text-lg text-muted-foreground">
        See past reports and how your scores change. {user?.isGuest && 'The interviews you did as a guest come with you.'}
      </p>
      {params.error && (
        <p role="alert" className="mb-6 border-l-4 border-correction bg-card p-4">
          Sign-in didn&apos;t finish. Try again. If you used an email link, open it in the same browser you asked from.
        </p>
      )}
      <SignInForm next={next} />
    </div>
  )
}
