import 'server-only'
import { createServerClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import { io } from 'next/cache'
import { cookies } from 'next/headers'

export async function createServerSupabase(): Promise<SupabaseClient> {
  const store = await cookies()
  await io() // Supabase checks the time when it reads a session, which must not happen while prerendering.
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) store.set(name, value, options)
          } catch {
            // Server Components can't write cookies. proxy.ts refreshes them instead.
          }
        },
      },
    },
  )
}

export type User = { id: string; isGuest: boolean }

/** The signed-in or guest user, from verified token claims. */
export async function getUser(db: SupabaseClient): Promise<User | null> {
  const { data } = await db.auth.getClaims()
  return data ? { id: data.claims.sub, isGuest: data.claims.is_anonymous === true } : null
}
