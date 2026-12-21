import 'server-only'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { createGroq } from '@ai-sdk/groq'
import { createOpenRouter } from '@openrouter/ai-sdk-provider'
import type { LanguageModel } from 'ai'
import { mockModel } from './mock'

export type ProviderName = 'gemini' | 'groq' | 'openrouter' | 'mock'
export type NamedModel = { name: ProviderName; model: LanguageModel }

const MAX_ATTEMPTS = 4

// Groq counts free limits for each model separately, so this one still works when the main one has run out.
const GROQ_BACKUP = 'openai/gpt-oss-20b'

/**
 * The fallback chain, in order. Providers without a key and a model are left out.
 * A model setting can be a comma-separated list, because free models are often rate-limited one at a time.
 */
export function getModels(): NamedModel[] {
  const env = process.env
  if (env.AI_MOCK === '1') {
    if (env.VERCEL_ENV === 'production') throw new Error('AI_MOCK must not be set in production')
    return [{ name: 'mock', model: mockModel() }]
  }

  const chain: { name: ProviderName; key?: string; id?: string; create: (apiKey: string, id: string) => LanguageModel }[] = [
    { name: 'gemini', key: env.GOOGLE_GENERATIVE_AI_API_KEY, id: env.GEMINI_MODEL, create: (apiKey, id) => createGoogleGenerativeAI({ apiKey })(id) },
    { name: 'groq', key: env.GROQ_API_KEY, id: env.GROQ_MODEL && `${env.GROQ_MODEL},${GROQ_BACKUP}`, create: (apiKey, id) => createGroq({ apiKey })(id) },
    { name: 'openrouter', key: env.OPENROUTER_API_KEY, id: env.OPENROUTER_MODEL, create: (apiKey, id) => 
      // Free models think before they answer, which can outlast the time limits. NVIDIA's let us
      // turn that off; some others refuse the request if it's off, so they get the shortest setting.
      createOpenRouter({ apiKey })(id, { reasoning: { effort: id.startsWith('nvidia/') ? 'none' : 'low' } }) },
  ]
  return chain
    .flatMap(({ name, key, id, create }) => {
      const ids = [...new Set((id ?? '').split(',').map(i => i.trim()).filter(Boolean))]
      return key ? ids.map(i => ({ name, model: create(key, i) })) : []
    })
    .slice(0, MAX_ATTEMPTS)
}
