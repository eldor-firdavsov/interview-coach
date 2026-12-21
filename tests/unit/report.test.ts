import { beforeEach, describe, expect, test, vi } from 'vitest'
import type { ReportEvent } from '@/lib/ai/coach'
import { fakeDb } from './fake-db'
import { interview } from './fixtures'
import { REPORT } from './models'

const mocks = vi.hoisted(() => ({ events: [] as unknown[], calls: 0, db: null as unknown }))
vi.mock('@/lib/ai/coach', async original => ({
  ...(await original<typeof import('@/lib/ai/coach')>()),
  streamReport: async function* () { mocks.calls++; yield* mocks.events },
}))
vi.mock('@/lib/db/client-server', () => ({ createServerSupabase: async () => mocks.db, getUser: async () => ({ id: 'u', isGuest: true }) }))
vi.mock('next/server', () => ({ after: () => {} }))

import { reduceReport, START } from '@/lib/report-state'
import { runReport } from '@/lib/db/interviews'
import { ReportSchema } from '@/lib/ai/schemas'
import { EXAMPLES } from '@/lib/example-report'
import { POST } from '@/app/api/interviews/[id]/report/route'

const done = interview([7, 4, 6, 5, 8])
const openRow = (): Record<string, unknown> => ({ id: 'i1', status: 'in_progress', report: null })
const healthy: ReportEvent[] = [{ type: 'partial', report: { verdict: 'So' } }, { type: 'done', report: REPORT }]
beforeEach(() => { mocks.events = healthy; mocks.calls = 0 })

describe('runReport', () => {
  test('saves the report before saying it is done', async () => {
    const row = openRow()
    const statusWhenEmitted: unknown[] = []
    await runReport(fakeDb({ interview_sessions: [row] }), done, () => statusWhenEmitted.push(row.status))
    expect(statusWhenEmitted).toEqual(['in_progress', 'completed'])
    expect(row).toMatchObject({ report: REPORT, overall_score: 6, status: 'completed' })
    expect(row.completed_at).toBeTruthy()
  })

  test('still saves when the reader has gone', async () => {
    const row = openRow()
    await runReport(fakeDb({ interview_sessions: [row] }), done, () => { throw new Error('closed') })
    expect(row.status).toBe('completed')
  })

  test('leaves the interview open when every provider fails', async () => {
    const row = openRow()
    const seen: ReportEvent[] = []
    mocks.events = [{ type: 'error' }]
    await runReport(fakeDb({ interview_sessions: [row] }), done, e => seen.push(e))
    expect(seen).toEqual([{ type: 'error' }])
    expect(row.status).toBe('in_progress')
  })

  test('replays a saved report without calling the AI', async () => {
    const seen: ReportEvent[] = []
    await runReport(fakeDb({}), { ...done, status: 'completed', report: REPORT }, e => seen.push(e))
    expect(seen).toEqual([{ type: 'done', report: REPORT }])
    expect(mocks.calls).toBe(0)
  })

  test('shows the first saved report when two runs overlap', async () => {
    const first = { ...REPORT, verdict: 'Saved first' }
    const seen: ReportEvent[] = []
    await runReport(fakeDb({ interview_sessions: [{ id: 'i1', status: 'completed', report: first }] }), done, e => seen.push(e))
    expect(seen.at(-1)).toEqual({ type: 'done', report: first })
  })
})

test('the report route refuses an unfinished interview', async () => {
  const id = '6f0b3c55-6f0e-4a63-9d3c-0d6a4f0f8f11'
  const row = {
    id, status: 'in_progress', job_title: null, company: null, job_description: 'JD', role_level: 'mid', overall_score: null,
    report: null, created_at: 'now', questions: [{ id: 'q1', position: 1, type: 'technical', text: 'Q?', answers: null }],
  }
  mocks.db = fakeDb({ interview_sessions: [row] })
  const res = await POST(new Request('http://test', { method: 'POST' }), { params: Promise.resolve({ id }) })
  expect(res.status).toBe(409)
})

test('a reset clears what was shown', () => {
  const partial = reduceReport(START, { type: 'partial', report: { verdict: 'Half' } })
  expect(partial.report).toEqual({ verdict: 'Half' })
  expect(reduceReport(partial, { type: 'reset' })).toEqual(START)
  expect(reduceReport(partial, { type: 'done', report: REPORT })).toEqual({ report: REPORT, status: 'done' })
  expect(reduceReport(partial, { type: 'error' }).status).toBe('error')
})

test.each(Object.values(EXAMPLES))('the $jobTitle example is a complete, valid report', example => {
  expect(ReportSchema.safeParse(example.report).success).toBe(true)
  expect(example.questions.map(q => q.position)).toEqual([1, 2, 3, 4, 5])
  for (const q of example.questions) expect(q.answer?.score).toBeGreaterThan(0)
})
