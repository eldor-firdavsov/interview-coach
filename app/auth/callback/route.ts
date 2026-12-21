import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'
import { mergeFromToken } from '@/lib/auth/merge'
import { safeNext } from '@/lib/auth/safe-next'
import { createServerSupabase } from '@/lib/db/client-server'

/** Where Google and email links land. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const goTo = (path: string) => NextResponse.redirect(new URL(path, origin))
  const store = await cookies()
  const db = await createServerSupabase()

  // A guest tried to attach a Google account, but it or its email already has a user here.
  // Sign in to that user instead. The merge below then moves the guest's interviews.
  if (['identity_already_exists', 'email_exists'].includes(searchParams.get('error_code') ?? '')) {
    const { data } = await db.auth.signInWithOAuth({
      provider: 'google', options: { redirectTo: `${origin}/auth/callback` },
    })
    return data.url ? NextResponse.redirect(data.url) : goTo('/sign-in?error=1')
  }

  const code = searchParams.get('code')
  const { data, error } = code
    ? await db.auth.exchangeCodeForSession(code)
    : { data: null, error: new Error(searchParams.get('error_description') ?? 'No sign-in code') }
  if (error || !data?.user) {
    console.error('Sign-in failed', error)
    return goTo('/sign-in?error=1')
  }

  try {
    await mergeFromToken(store.get('merge_from')?.value, data.user.id)
  } catch (mergeError) {
    // Keep the cookie: the guest's interviews are untouched and can still be moved.
    console.error('Guest merge failed', mergeError)
    return goTo('/sign-in?merge=failed')
  }
  const next = safeNext(store.get('auth_next')?.value)
  store.delete('merge_from')
  store.delete('auth_next')
  return goTo(next)
}
