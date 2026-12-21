import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { readMergeToken } from './merge-token'

// The only code that uses the secret key, which bypasses row-level security.
const createAdmin = () => createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
)

/** Moves a guest's interviews into an existing account, then deletes the guest. */
export async function mergeGuest(
  admin: SupabaseClient, { guestId, userId }: { guestId: string; userId: string },
): Promise<'merged' | 'same_user' | 'refused'> {
  if (guestId === userId) return 'same_user'

  const { data, error } = await admin.auth.admin.getUserById(guestId)
  if (error && error.status !== 404) throw error
  if (!data.user?.is_anonymous) return 'refused'

  const moved = await admin.from('interview_sessions').update({ user_id: userId }).eq('user_id', guestId)
  if (moved.error) throw moved.error

  // Deleting a user deletes their interviews, so this must come after the move.
  const removed = await admin.auth.admin.deleteUser(guestId)
  if (removed.error) console.error('Guest account was not deleted', removed.error)
  return 'merged'
}

/** Merges the guest named in a signed token. Throws if the move failed and should be retried. */
export async function mergeFromToken(token: string | undefined, userId: string): Promise<'no_guest' | 'merged' | 'same_user' | 'refused'> {
  const guestId = token ? readMergeToken(token) : null
  return guestId ? mergeGuest(createAdmin(), { guestId, userId }) : 'no_guest'
}
