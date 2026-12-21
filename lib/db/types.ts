import type { QuestionType, Report, RoleLevel } from '@/lib/ai/schemas'

export type InterviewQuestion = {
  id: string; position: number; type: QuestionType; text: string
  answer: { text: string; score: number | null; tip: string | null } | null
}

export type Interview = {
  id: string; status: 'in_progress' | 'completed'
  jobTitle: string | null; company: string | null
  jobDescription: string; level: RoleLevel
  overallScore: number | null; report: Report | null; createdAt: string
  questions: InterviewQuestion[]
}

type AnswerRow = { answer_text: string; score: number | null; tip: string | null }

/** Maps a session row with nested questions and answers, as selected by getInterview. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped database row
export function toInterview(row: any): Interview {
  return {
    id: row.id, status: row.status, jobTitle: row.job_title, company: row.company,
    jobDescription: row.job_description, level: row.role_level,
    overallScore: row.overall_score, report: row.report, createdAt: row.created_at,
    questions: [...row.questions]
      .sort((a, b) => a.position - b.position)
      .map(({ id, position, type, text, answers }) => {
        const answer: AnswerRow | null = answers
        return {
          id, position, type, text,
          answer: answer && { text: answer.answer_text, score: answer.score, tip: answer.tip },
        }
      }),
  }
}

/** The first question without a score, or null when all are scored. */
export function currentPosition(interview: Interview): number | null {
  return interview.questions.find(q => q.answer?.score == null)?.position ?? null
}

export function interviewTitle({ jobTitle, company }: Pick<Interview, 'jobTitle' | 'company'>, untitled = 'Untitled role'): string {
  return [jobTitle ?? untitled, company].filter(Boolean).join(' · ')
}

export type InterviewSummary = {
  id: string; title: string; createdAt: string; completedAt: string | null
  status: Interview['status']; overallScore: number | null
}

/** Scores of completed interviews, oldest first. */
export function trend(items: InterviewSummary[]): { date: string; score: number }[] {
  return items
    .flatMap(i => (i.status === 'completed' && i.completedAt && i.overallScore !== null
      ? [{ date: i.completedAt, score: i.overallScore }] : []))
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
}
