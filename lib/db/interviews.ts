import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { generateQuestions } from '@/lib/ai/coach'
import { AllProvidersFailedError } from '@/lib/ai/fallback'
import type { RoleLevel } from '@/lib/ai/schemas'

const LIMITS = ['limit_guest', 'limit_ip', 'limit_user'] as const
export type StartError = (typeof LIMITS)[number] | 'busy'
export type StartResult = { ok: true; id: string } | { ok: false; error: StartError }

/** Reserves a slot, writes the questions, then saves both as a new interview. */
export async function startInterview(
  db: SupabaseClient,
  { jobDescription, level, ipHash }: { jobDescription: string; level: RoleLevel; ipHash: string },
): Promise<StartResult> {
  const reservation = await db.rpc('reserve_session', { p_ip_hash: ipHash })
  if (reservation.error) {
    const limit = LIMITS.find(l => l === reservation.error.message)
    if (limit) return { ok: false, error: limit }
    if (reservation.error.message === 'limit_global') return { ok: false, error: 'busy' }
    throw reservation.error
  }

  try {
    const { value } = await generateQuestions({ jobDescription, level })
    const created = await db.rpc('create_interview', {
      p_usage_id: reservation.data,
      p_job_description: jobDescription,
      p_role_level: level,
      p_job_title: value.jobTitle,
      p_company: value.company,
      p_questions: value.questions,
    })
    if (created.error) throw created.error
    return { ok: true, id: created.data }
  } catch (error) {
    await db.rpc('release_session', { p_usage_id: reservation.data })
    if (!(error instanceof AllProvidersFailedError)) throw error
    console.error(error.message)
    return { ok: false, error: 'busy' }
  }
}
