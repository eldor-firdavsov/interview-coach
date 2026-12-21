import { afterEach, describe, expect, test, vi } from 'vitest'
import type { LanguageModel } from 'ai'
import { AllProvidersFailedError, runWithFallback } from '@/lib/ai/fallback'
import { getModels, type NamedModel } from '@/lib/ai/providers'

const models: NamedModel[] = (['gemini', 'groq', 'openrouter'] as const)
  .map(name => ({ name, model: name as LanguageModel }))

describe('runWithFallback', () => {
  test('uses the first provider when it works', async () => {
    const called: unknown[] = []
    const result = await runWithFallback(models, 1000, async m => { called.push(m); return 'ok' })
    expect(result).toEqual({ value: 'ok', provider: 'gemini' })
    expect(called).toEqual(['gemini'])
  })

  test('moves on when a provider throws', async () => {
    const result = await runWithFallback(models, 1000, async m => {
      if (m === 'gemini') throw new Error('rate limited')
      return 'ok'
    })
    expect(result.provider).toBe('groq')
  })

  test('aborts and moves on when a provider hangs', async () => {
    let hung: AbortSignal | undefined
    const result = await runWithFallback(models, 20, (m, signal) => {
      if (m !== 'gemini') return Promise.resolve('ok')
      hung = signal
      return new Promise<string>(() => {})
    })
    expect(result.provider).toBe('groq')
    expect(hung?.aborted).toBe(true)
  })

  test('stops in time for the function to answer, however many providers hang', async () => {
    vi.useFakeTimers()
    let failed = false
    void runWithFallback([...models, ...models], 18_000, () => new Promise<string>(() => {})).catch(() => { failed = true })
    await vi.advanceTimersByTimeAsync(55_000)
    vi.useRealTimers()
    expect(failed).toBe(true)
  })

  test('reports every failure in order when all fail', async () => {
    const error = await runWithFallback(models, 1000, async m => { throw new Error(`${m} down`) }).catch(e => e)
    expect(error).toBeInstanceOf(AllProvidersFailedError)
    expect(error.failures.map((f: { provider: string }) => f.provider)).toEqual(['gemini', 'groq', 'openrouter'])
  })
})

describe('getModels', () => {
  afterEach(() => vi.unstubAllEnvs())
  const configure = (over: Record<string, string> = {}) => {
    const env = {
      GOOGLE_GENERATIVE_AI_API_KEY: 'k', GEMINI_MODEL: 'g', GROQ_API_KEY: 'k', GROQ_MODEL: 'q',
      OPENROUTER_API_KEY: 'k', OPENROUTER_MODEL: 'o', AI_MOCK: '', VERCEL_ENV: '', ...over,
    }
    for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value)
  }
  const names = () => getModels().map(m => m.name)

  test('keeps the fallback order', () => {
    configure()
    expect(names()).toEqual(['gemini', 'groq', 'groq', 'openrouter'])
  })

  test('skips a provider missing its key or model', () => {
    configure({ GROQ_API_KEY: '' })
    expect(names()).toEqual(['gemini', 'openrouter'])
    configure({ GEMINI_MODEL: '' })
    expect(names()).toEqual(['groq', 'groq', 'openrouter'])
  })

  test('mock mode replaces every provider, and is refused in production', () => {
    configure({ AI_MOCK: '1' })
    expect(names()).toEqual(['mock'])
    configure({ AI_MOCK: '1', VERCEL_ENV: 'production' })
    expect(() => getModels()).toThrow(/production/)
  })
})
