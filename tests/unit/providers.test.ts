import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { getModels } from '@/lib/ai/providers'

const NAMES = ['AI_MOCK', 'GOOGLE_GENERATIVE_AI_API_KEY', 'GEMINI_MODEL', 'GROQ_API_KEY', 'GROQ_MODEL', 'OPENROUTER_API_KEY', 'OPENROUTER_MODEL']
beforeEach(() => { for (const name of NAMES) vi.stubEnv(name, '') })
afterEach(() => vi.unstubAllEnvs())
const chain = () => getModels().map(m => [m.name, (m.model as { modelId: string }).modelId])

test('providers without a key and a model are skipped', () => {
  vi.stubEnv('GROQ_API_KEY', 'k')
  vi.stubEnv('GOOGLE_GENERATIVE_AI_API_KEY', 'k')
  vi.stubEnv('GEMINI_MODEL', 'g')
  expect(chain()).toEqual([['gemini', 'g']])
})

test('one provider can list several models, tried in order', () => {
  vi.stubEnv('OPENROUTER_API_KEY', 'k')
  vi.stubEnv('OPENROUTER_MODEL', 'a/one:free, b/two:free,')
  expect(chain()).toEqual([['openrouter', 'a/one:free'], ['openrouter', 'b/two:free']])
})

test('Groq has a backup model with its own free limits', () => {
  vi.stubEnv('GROQ_API_KEY', 'k')
  vi.stubEnv('GROQ_MODEL', 'big')
  expect(chain()).toEqual([['groq', 'big'], ['groq', 'openai/gpt-oss-20b']])
  vi.stubEnv('GROQ_MODEL', 'openai/gpt-oss-20b')
  expect(chain()).toEqual([['groq', 'openai/gpt-oss-20b']])
})

test('at most four attempts', () => {
  vi.stubEnv('OPENROUTER_API_KEY', 'k')
  vi.stubEnv('OPENROUTER_MODEL', 'a,b,c,d,e')
  expect(chain()).toHaveLength(4)
})
