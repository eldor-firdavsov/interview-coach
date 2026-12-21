import { z } from 'zod'

export const QUESTION_TYPES = ['behavioral', 'technical', 'role_fit'] as const
export const ROLE_LEVELS = ['junior', 'mid', 'senior'] as const

const score = z.number().int().min(1).max(10)
const line = z.string().trim().min(1)

export const QuestionSetSchema = z.object({
  jobTitle: z.string().nullable(),
  company: z.string().nullable(),
  questions: z.array(z.object({ type: z.enum(QUESTION_TYPES), text: line.max(2000) })).length(5),
})

export const AnswerScoreSchema = z.object({ score, tip: line })

export const ReportSchema = z.object({
  overallScore: score,
  verdict: line,
  strengths: z.array(line).min(2).max(4),
  weakSpots: z.array(line).min(2).max(4),
  strongerAnswer: line,
  practiceNext: z.array(line).min(2).max(3),
})

export type QuestionType = (typeof QUESTION_TYPES)[number]
export type RoleLevel = (typeof ROLE_LEVELS)[number]
export type QuestionSet = z.infer<typeof QuestionSetSchema>
export type AnswerScore = z.infer<typeof AnswerScoreSchema>
export type Report = z.infer<typeof ReportSchema>
