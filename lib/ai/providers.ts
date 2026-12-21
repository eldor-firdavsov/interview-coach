import 'server-only'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { createGroq } from '@ai-sdk/groq'
import { createOpenRouter } from '@openrouter/ai-sdk-provider'
import type { LanguageModel } from 'ai'
import { mockModel } from './mock'

export type ProviderName = 'gemini' | 'groq' | 'openrouter' | 'mock'
export type NamedModel = { name: ProviderName; model: LanguageModel }

/** The fallback chain, in order. Providers without a key and a model are left out. */
export function getModels(): NamedModel[] {
  const env = process.env
  if (env.AI_MOCK === '1') {
    if (env.VERCEL_ENV === 'production') throw new Error('AI_MOCK must not be set in production')
    return [{ name: 'mock', model: mockModel() }]
  }

  const chain: { name: ProviderName; key?: string; id?: string; create: (apiKey: string, id: string) => LanguageModel }[] = [
    { name: 'gemini', key: env.GOOGLE_GENERATIVE_AI_API_KEY, id: env.GEMINI_MODEL, create: (apiKey, id) => createGoogleGenerativeAI({ apiKey })(id) },
    { name: 'groq', key: env.GROQ_API_KEY, id: env.GROQ_MODEL, create: (apiKey, id) => createGroq({ apiKey })(id) },
    { name: 'openrouter', key: env.OPENROUTER_API_KEY, id: env.OPENROUTER_MODEL, create: (apiKey, id) => createOpenRouter({ apiKey })(id) },
  ]
  return chain.flatMap(({ name, key, id, create }) => (key && id ? [{ name, model: create(key, id) }] : []))
}
