import { APICallError, simulateReadableStream } from 'ai'
import { MockLanguageModelV4 } from 'ai/test'
import type { NamedModel, ProviderName } from '@/lib/ai/providers'
import type { Report } from '@/lib/ai/schemas'

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
}
const finishReason = { unified: 'stop' as const, raw: undefined }

export const REPORT: Report = {
  overallScore: 6, verdict: 'Solid', strengths: ['a', 'b'], weakSpots: ['c', 'd'],
  strongerAnswer: 'Better', practiceNext: ['e', 'f'],
}

/** A provider that answers generate calls with this JSON. */
export const answering = (name: ProviderName, value: unknown) => {
  const model = new MockLanguageModelV4({
    doGenerate: async () => ({ content: [{ type: 'text', text: JSON.stringify(value) }], finishReason, usage, warnings: [] }),
  })
  return { name, model }
}

export const broken = (name: ProviderName): NamedModel => ({
  name,
  model: new MockLanguageModelV4({
    doGenerate: async () => { throw new Error('rate limited') },
    doStream: async () => { throw new Error('rate limited') },
  }),
})

/** A provider that streams these pieces of text, then finishes or dies. */
export const streaming = (name: ProviderName, pieces: string[], dies = false): NamedModel => ({
  name,
  model: new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: 'text-start', id: '1' },
          ...pieces.map(delta => ({ type: 'text-delta' as const, id: '1', delta })),
          ...(dies
            ? [{ type: 'error' as const, error: new Error('connection lost') }]
            : [{ type: 'text-end' as const, id: '1' }, { type: 'finish' as const, finishReason, usage }]),
        ],
      }),
    }),
  }),
})

/** Refuses the first calls because of a rate limit that ends after `seconds`, then works. */
export const limited = (name: ProviderName, seconds: number, works: NamedModel, times = 1): NamedModel => {
  const real = works.model as MockLanguageModelV4
  let calls = 0
  const refuse = () => {
    if (calls++ < times) throw new APICallError({
      message: 'Rate limit reached', url: 'http://ai', requestBodyValues: {}, statusCode: 429, responseHeaders: { 'retry-after': String(seconds) },
    })
  }
  return { name, model: new MockLanguageModelV4({
    doGenerate: async options => { refuse(); return real.doGenerate(options) },
    doStream: async options => { refuse(); return real.doStream(options) },
  }) }
}
