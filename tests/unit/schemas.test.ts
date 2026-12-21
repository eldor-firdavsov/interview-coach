import { expect, test } from 'vitest'
import { AnswerScoreSchema, QuestionSetSchema, ReportSchema } from '@/lib/ai/schemas'

const question = { type: 'technical', text: 'How?' }
const report = {
  overallScore: 6, verdict: 'Solid', strengths: ['a', 'b'], weakSpots: ['a', 'b'],
  strongerAnswer: 'Better', practiceNext: ['a', 'b'],
}

test('a question set has exactly five questions', () => {
  const set = (n: number) => ({ jobTitle: 'Engineer', company: null, questions: Array(n).fill(question) })
  expect(QuestionSetSchema.safeParse(set(5)).success).toBe(true)
  expect(QuestionSetSchema.safeParse(set(4)).success).toBe(false)
  expect(QuestionSetSchema.safeParse(set(6)).success).toBe(false)
})

test.each([0, 11, 7.5])('a score of %s is rejected', score => {
  expect(AnswerScoreSchema.safeParse({ score, tip: 'Be specific' }).success).toBe(false)
  expect(ReportSchema.safeParse({ ...report, overallScore: score }).success).toBe(false)
})

test('a report needs at least two strengths', () => {
  expect(ReportSchema.safeParse(report).success).toBe(true)
  expect(ReportSchema.safeParse({ ...report, strengths: ['a'] }).success).toBe(false)
})
