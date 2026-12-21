import { beforeEach, describe, expect, test, vi } from 'vitest'
import { fakeDb } from './fake-db'
import { interview } from './fixtures'
import { broken } from './models'

const mocks = vi.hoisted(() => ({ db: null as unknown, user: null as unknown, scored: [] as string[], fail: false }))
vi.mock('@/lib/db/client-server', () => ({ createServerSupabase: async () => mocks.db, getUser: async () => mocks.user }))
vi.mock('@/lib/ai/coach', async original => ({
  ...(await original<typeof import('@/lib/ai/coach')>()),
  scoreAnswer: async ({ answer }: { answer: string }) => {
    const { AllProvidersFailedError } = await import('@/lib/ai/fallback')
    if (mocks.fail) throw new AllProvidersFailedError([{ provider: broken('groq').name, error: new Error('down') }])
    mocks.scored.push(answer)
    return { value: { score: 5 + mocks.scored.length, tip: `Tip for ${answer}` }, provider: 'groq' }
  },
}))

import { submitAnswer } from '@/lib/db/interviews'
import { currentPosition, toInterview } from '@/lib/db/types'
import { POST } from '@/app/api/interviews/[id]/answers/route'

beforeEach(() => { mocks.scored = []; mocks.fail = false })

test.each([
  ['nothing answered', [], 1], ['two scored', [7, 8], 3], ['third saved but not scored', [7, 8, null], 3], ['all scored', [7, 8, 6, 5, 9], null],
])('current question with %s', (_, scores, position) => {
  expect(currentPosition(interview(scores))).toBe(position)
})

test('database rows become an interview in question order', () => {
  const row = {
    id: 'i1', status: 'in_progress', job_title: 'Dev', company: null, job_description: 'JD', role_level: 'mid',
    overall_score: null, report: null, created_at: 'now',
    questions: [
      { id: 'q2', position: 2, type: 'technical', text: 'Two?', answers: null },
      { id: 'q1', position: 1, type: 'behavioral', text: 'One?', answers: { answer_text: 'A', score: 4, tip: 'T' } },
    ],
  }
  expect(toInterview(row).questions).toEqual([
    { id: 'q1', position: 1, type: 'behavioral', text: 'One?', answer: { text: 'A', score: 4, tip: 'T' } },
    { id: 'q2', position: 2, type: 'technical', text: 'Two?', answer: null },
  ])
})

describe('submitAnswer', () => {
  test('stores the answer, then its score', async () => {
    const answers: Record<string, unknown>[] = []
    expect(await submitAnswer(fakeDb({ answers }), interview(), 'q1', 'Mine')).toEqual({ ok: true, text: 'Mine', score: 6, tip: 'Tip for Mine' })
    expect(answers).toEqual([{ question_id: 'q1', answer_text: 'Mine', score: 6, tip: 'Tip for Mine', provider: 'groq' }])
  })

  test('returns the stored score for a question already scored', async () => {
    expect(await submitAnswer(fakeDb({}), interview([7]), 'q1', 'New text')).toEqual({ ok: true, text: interview([7]).questions[0].answer!.text, score: 7, tip: 'Tip' })
    expect(mocks.scored).toEqual([])
  })

  test('scores the first text when a second one arrives', async () => {
    const answers = [{ question_id: 'q1', answer_text: 'First', score: null }]
    const result = await submitAnswer(fakeDb({ answers }), interview(), 'q1', 'Second')
    expect(result).toMatchObject({ ok: true, text: 'First' }) // The page shows the text that was scored.
    expect(mocks.scored).toEqual(['First'])
  })

  test('two clicks at once store one answer and return one score', async () => {
    const answers: Record<string, unknown>[] = []
    const db = fakeDb({ answers })
    const [a, b] = await Promise.all([1, 2].map(() => submitAnswer(db, interview(), 'q1', 'Mine')))
    expect(answers).toHaveLength(1)
    expect(a).toEqual(b)
    expect(a).toMatchObject({ ok: true, score: answers[0].score })
  })

  test('refuses to skip ahead', async () => {
    expect(await submitAnswer(fakeDb({}), interview([7]), 'q4', 'x')).toEqual({ ok: false, error: 'out_of_order' })
    expect(await submitAnswer(fakeDb({}), interview(), 'nope', 'x')).toEqual({ ok: false, error: 'not_found' })
  })

  test('keeps the answer when scoring fails, and scores it on retry', async () => {
    const answers: Record<string, unknown>[] = []
    const db = fakeDb({ answers })
    mocks.fail = true
    expect(await submitAnswer(db, interview(), 'q1', 'Mine')).toEqual({ ok: false, error: 'scoring_failed' })
    expect(answers[0]).toMatchObject({ answer_text: 'Mine', score: null })
    mocks.fail = false
    expect(await submitAnswer(db, interview([null]), 'q1', '')).toMatchObject({ ok: true })
    expect(mocks.scored).toEqual(['Mine'])
  })
})

describe('POST answers', () => {
  const ID = '6f0b3c55-6f0e-4a63-9d3c-0d6a4f0f8f11'
  const post = (answer: string, id = ID) => POST(
    new Request('http://test', { method: 'POST', body: JSON.stringify({ questionId: ID, answer }) }), { params: Promise.resolve({ id }) })
  beforeEach(() => { mocks.db = fakeDb({}); mocks.user = { id: 'u', isGuest: true } })

  test('refuses blank and oversized answers', async () => {
    expect((await post('  \n ')).status).toBe(400)
    expect((await post('x'.repeat(4001))).status).toBe(400)
  })
  test("an interview the user can't see is not found", async () => {
    expect((await post('Fine')).status).toBe(404)
    expect((await post('Fine', 'not-an-id')).status).toBe(404)
  })
  test('someone with no session is refused', async () => {
    mocks.user = null
    expect((await post('Fine')).status).toBe(401)
  })
})
