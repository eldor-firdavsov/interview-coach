import { expect, test } from 'vitest'
import { interviewTitle, trend, type InterviewSummary } from '@/lib/db/types'

test('titles use whatever the job description gave', () => {
  expect(interviewTitle({ jobTitle: 'Data Analyst', company: 'Acme' })).toBe('Data Analyst · Acme')
  expect(interviewTitle({ jobTitle: 'Data Analyst', company: null })).toBe('Data Analyst')
  expect(interviewTitle({ jobTitle: null, company: null })).toBe('Untitled role')
})

test('the trend has completed interviews only, oldest first', () => {
  const item = (completedAt: string | null, overallScore: number | null): InterviewSummary => ({
    id: String(completedAt), title: 'Dev', createdAt: '2026-01-01T00:00:00Z', completedAt, overallScore,
    status: completedAt ? 'completed' : 'in_progress',
  })
  expect(trend([item('2026-03-02T00:00:00Z', 8), item(null, null), item('2026-01-05T00:00:00Z', 5)])).toEqual([
    { date: '2026-01-05T00:00:00Z', score: 5 }, { date: '2026-03-02T00:00:00Z', score: 8 },
  ])
})
