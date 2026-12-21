import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { generateQuestions, scoreAnswer, streamReport, type ReportEvent } from '@/lib/ai/coach'
import { AllProvidersFailedError } from '@/lib/ai/fallback'
import type { RoleLevel } from '@/lib/ai/schemas'
import type { Locale } from '@/lib/i18n/config'
import { currentPosition, interviewTitle, toInterview, type Interview, type InterviewSummary } from './types'

const LIMITS = ['limit_guest', 'limit_ip', 'limit_user'] as const
export type StartError = (typeof LIMITS)[number] | 'busy'
export type StartResult = { ok: true; id: string } | { ok: false; error: StartError }

/** Reserves a slot, writes the questions, then saves both as a new interview. */
export async function startInterview(
  db: SupabaseClient,
  { jobDescription, level, language, ipHash }: { jobDescription: string; level: RoleLevel; language: Locale; ipHash: string },
): Promise<StartResult> {
  const reservation = await db.rpc('reserve_session', { p_ip_hash: ipHash })
  if (reservation.error) {
    const limit = LIMITS.find(l => l === reservation.error.message)
    if (limit) return { ok: false, error: limit }
    if (reservation.error.message === 'limit_global') return { ok: false, error: 'busy' }
    throw reservation.error
  }

  try {
    const { value } = await generateQuestions({ jobDescription, level, language })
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
    // Any other failure keeps the slot. Otherwise, repeating it would give unlimited AI calls.
    if (!(error instanceof AllProvidersFailedError)) throw error
    await db.rpc('release_session', { p_usage_id: reservation.data })
    console.error(error.message)
    return { ok: false, error: 'busy' }
  }
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

/** Null when it doesn't exist or belongs to someone else. Row-level security makes those the same. */
export async function getInterview(db: SupabaseClient, id: string): Promise<Interview | null> {
  if (!UUID.test(id)) return null
  const { data, error } = await db
    .from('interview_sessions')
    .select(`id, status, job_title, company, job_description, role_level, overall_score, report, created_at,
      questions (id, position, type, text, answers (answer_text, score, tip))`)
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data && toInterview(data)
}

/** The user's interviews, newest first. */
export async function listInterviews(db: SupabaseClient, untitled?: string): Promise<InterviewSummary[]> {
  const { data, error } = await db
    .from('interview_sessions')
    .select('id, status, job_title, company, overall_score, created_at, completed_at')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data.map(row => ({
    id: row.id, title: interviewTitle({ jobTitle: row.job_title, company: row.company }, untitled),
    createdAt: row.created_at, completedAt: row.completed_at, status: row.status, overallScore: row.overall_score,
  }))
}

export type SubmitResult =
  /** `text` is the answer that was scored, which may be an earlier one. */
  | { ok: true; text: string; score: number; tip: string }
  | { ok: false; error: 'not_found' | 'out_of_order' | 'scoring_failed' }

const UNIQUE_VIOLATION = '23505'

/**
 * Saves the answer, then scores it. Safe to repeat: the first text and the
 * first score win, so a double click or a retry returns the same result.
 */
export async function submitAnswer(
  db: SupabaseClient, interview: Interview, questionId: string, text: string,
): Promise<SubmitResult> {
  const question = interview.questions.find(q => q.id === questionId)
  if (!question) return { ok: false, error: 'not_found' }
  if (question.answer?.score != null) {
    return { ok: true, text: question.answer.text, score: question.answer.score, tip: question.answer.tip ?? '' }
  }
  if (question.position !== currentPosition(interview)) return { ok: false, error: 'out_of_order' }

  const inserted = await db.from('answers').insert({ question_id: questionId, answer_text: text })
  if (inserted.error && inserted.error.code !== UNIQUE_VIOLATION) throw inserted.error

  const readStored = async () => {
    const { data, error } = await db.from('answers').select('answer_text, score, tip').eq('question_id', questionId).maybeSingle()
    if (error || !data) throw error ?? new Error('Saved answer is missing')
    return data as { answer_text: string; score: number | null; tip: string | null }
  }

  let answer = text
  if (inserted.error) {
    const stored = await readStored()
    if (stored.score !== null) return { ok: true, text: stored.answer_text, score: stored.score, tip: stored.tip ?? '' }
    answer = stored.answer_text
  }

  try {
    const { value, provider } = await scoreAnswer({
      jobDescription: interview.jobDescription, level: interview.level,
      question: question.text, type: question.type, answer,
    })
    // The database only accepts a score where there is none yet.
    const saved = await db.from('answers').update({ ...value, provider }).eq('question_id', questionId).select('score, tip').maybeSingle()
    if (saved.error) throw saved.error
    const final = saved.data ?? (await readStored())
    return { ok: true, text: answer, score: final.score!, tip: final.tip ?? '' }
  } catch (error) {
    if (!(error instanceof AllProvidersFailedError)) throw error
    console.error(error.message)
    return { ok: false, error: 'scoring_failed' }
  }
}

/** Writes and saves the report. Finishes even if nobody is reading the events any more. */
export async function runReport(
  db: SupabaseClient, interview: Interview, emit: (event: ReportEvent) => void,
): Promise<void> {
  const send = (event: ReportEvent) => {
    try { emit(event) } catch { /* The reader has gone. Keep going so the report is saved. */ }
  }
  if (interview.report) return send({ type: 'done', report: interview.report })

  try {
    const { jobDescription, level } = interview
    const answers = interview.questions.map(q => ({
      position: q.position, type: q.type, question: q.text,
      answer: q.answer!.text, score: q.answer!.score!, tip: q.answer!.tip ?? '',
    }))
    for await (const event of streamReport({ jobDescription, level, answers })) {
      if (event.type !== 'done') {
        send(event)
        continue
      }
      const saved = await db.from('interview_sessions')
        .update({
          report: event.report, overall_score: event.report.overallScore,
          status: 'completed', completed_at: new Date().toISOString(),
        })
        .eq('id', interview.id).select('report').maybeSingle()
      if (saved.error) throw saved.error
      if (saved.data) return send(event)

      // Another run finished first, and a completed report can't be changed.
      const existing = await db.from('interview_sessions').select('report').eq('id', interview.id).maybeSingle()
      if (!existing.data?.report) throw existing.error ?? new Error('Report was not saved')
      return send({ type: 'done', report: existing.data.report })
    }
  } catch (error) {
    console.error('Report failed', error)
    send({ type: 'error' })
  }
}
