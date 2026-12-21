'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { mergeFromToken } from '@/lib/auth/merge'
import { signMergeToken } from '@/lib/auth/merge-token'
import { safeNext } from '@/lib/auth/safe-next'
import { createServerSupabase, getUser } from '@/lib/db/client-server'

/** Remembers where to go after sign-in and, for a guest, whose interviews to bring along. */
export async function prepareSignIn(next: string): Promise<{ isGuest: boolean }> {
  const store = await cookies()
  const user = await getUser(await createServerSupabase())
  const options = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 3600 } as const
  store.set('auth_next', safeNext(next), options)
  if (user?.isGuest) store.set('merge_from', signMergeToken(user.id), options)
  return { isGuest: user?.isGuest ?? false }
}

/** Second attempt at moving guest interviews, for when the first one failed. */
export async function retryMerge(): Promise<void> {
  const store = await cookies()
  const user = await getUser(await createServerSupabase())
  if (!user || user.isGuest) redirect('/sign-in')
  let result
  try {
    result = await mergeFromToken(store.get('merge_from')?.value, user.id)
  } catch (error) {
    console.error('Guest merge failed again', error)
    redirect('/sign-in?merge=failed')
  }
  store.delete('merge_from')
  redirect(result === 'no_guest' ? '/sign-in?merge=expired' : '/dashboard')
}
