import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { generateQuestions, scoreAnswer, streamReport, weakest, type ReportEvent, type ScoredAnswer } from '@/lib/ai/coach'
import type { NamedModel } from '@/lib/ai/providers'
import { answering, broken, limited, REPORT, streaming } from './models'

const answers: ScoredAnswer[] = [7, 4, 4, 8, 6].map((score, i) => ({
  position: i + 1, type: 'technical', question: `Q${i + 1}?`, answer: `A${i + 1}`, score, tip: 't',
}))
const job = { jobDescription: 'Build maps', level: 'mid' as const }
const pieces = JSON.stringify(REPORT).match(/.{1,30}/g)!

async function collect(models: NamedModel[]) {
  const events: ReportEvent[] = []
  for await (const e of streamReport({ ...job, answers }, models)) events.push(e)
  return events
}
const types = (events: ReportEvent[]) => events.map(e => e.type)

test('an invalid score from one provider falls through to the next', async () => {
  const result = await scoreAnswer(
    { ...job, question: 'Q?', type: 'technical', answer: 'A' },
    [answering('gemini', { score: 11, tip: 'x' }), answering('groq', { score: 6, tip: 'Be specific' })])
  expect(result).toEqual({ value: { score: 6, tip: 'Be specific' }, provider: 'groq' })
})

test('four questions from one provider falls through to the next', async () => {
  const set = (n: number) => ({ jobTitle: 'Dev', company: null, questions: Array(n).fill({ type: 'technical', text: 'How?' }) })
  const result = await generateQuestions({ ...job, language: 'en' }, [answering('gemini', set(4)), answering('groq', set(5))])
  expect(result.provider).toBe('groq')
  expect(result.value.questions).toHaveLength(5)
})

test('the weakest answer is the lowest score, earliest first', () => {
  expect(weakest(answers).position).toBe(2)
})

describe('a short rate limit', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })
  const finish = async <T,>(work: Promise<T>) => { await vi.advanceTimersByTimeAsync(60_000); return work }

  test('the report waits for it to end when no other provider works', async () => {
    const events = await finish(collect([limited('groq', 10, streaming('groq', pieces)), broken('openrouter')]))
    expect(events.at(-1)).toEqual({ type: 'done', report: REPORT })
  })

  test('it waits again if the limit is still there', async () => {
    const events = await finish(collect([limited('groq', 5, streaming('groq', pieces), 3)]))
    expect(events.at(-1)).toEqual({ type: 'done', report: REPORT })
  })

  test('so does a score', async () => {
    const good = answering('groq', { score: 6, tip: 'Be specific' })
    const result = await finish(scoreAnswer({ ...job, question: 'Q?', type: 'technical', answer: 'A' }, [limited('groq', 5, good), broken('openrouter')]))
    expect(result.value.score).toBe(6)
  })

  test('another provider is used first, without waiting', async () => {
    vi.useRealTimers()
    const events = await collect([limited('groq', 10, streaming('groq', pieces)), streaming('openrouter', pieces)])
    expect(events.at(-1)).toEqual({ type: 'done', report: REPORT })
  })

  test('a limit that lasts for hours is not waited for', async () => {
    const events = await collect([limited('groq', 5000, streaming('groq', pieces))])
    expect(events.at(-1)).toEqual({ type: 'error' })
  })
})

describe('streamReport', () => {
  test('streams partial reports, then one complete report', async () => {
    const events = await collect([streaming('gemini', pieces)])
    expect(types(events).slice(0, -1).every(t => t === 'partial')).toBe(true)
    expect(events.length).toBeGreaterThan(2)
    expect(events.at(-1)).toEqual({ type: 'done', report: REPORT })
  })

  test('starts over when a provider dies partway', async () => {
    const events = await collect([streaming('gemini', pieces.slice(0, 3), true), streaming('groq', pieces)])
    const reset = types(events).indexOf('reset')
    expect(reset).toBeGreaterThan(0)
    expect(types(events).filter(t => t === 'reset')).toHaveLength(1)
    expect(events.at(-1)).toEqual({ type: 'done', report: REPORT })
  })

  test('never shows parts with the wrong shape', async () => {
    const bad = JSON.stringify({ verdict: { a: 1 }, overallScore: 42, strengths: [{ point: 'a' }, 'fine'], weakSpots: 'none', extra: 1 })
    const events = await collect([streaming('gemini', [bad]), streaming('groq', pieces)])
    expect(events[0]).toEqual({ type: 'partial', report: { strengths: ['fine'] } })
    expect(events.at(-1)).toEqual({ type: 'done', report: REPORT })
  })

  test('starts over when a finished report is invalid', async () => {
    const bad = JSON.stringify({ ...REPORT, overallScore: 42 })
    const events = await collect([streaming('gemini', [bad]), streaming('groq', pieces)])
    expect(types(events)).toContain('reset')
    expect(events.at(-1)).toEqual({ type: 'done', report: REPORT })
    expect(types(events).filter(t => t === 'done')).toHaveLength(1)
  })

  test('ends with an error when every provider fails', async () => {
    const events = await collect([broken('gemini'), streaming('groq', pieces.slice(0, 2), true)])
    expect(events.at(-1)).toEqual({ type: 'error' })
    expect(types(events)).not.toContain('done')
  })
})
