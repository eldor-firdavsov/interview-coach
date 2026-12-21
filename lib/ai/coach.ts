import 'server-only'
import { generateText, Output, streamText, type DeepPartial } from 'ai'
import type { z } from 'zod'
import { attempts, runWithFallback, untilAborted } from './fallback'
import { questionsPrompt, reportPrompt, scorePrompt, type Prompt } from './prompts'
import type { Locale } from '@/lib/i18n/config'
import { getModels, type NamedModel } from './providers'
export { weakest } from './weakest'
import {
  AnswerScoreSchema, QuestionSetSchema, ReportSchema, safePartial,
  type QuestionType, type Report, type RoleLevel,
} from './schemas'

const TIMEOUT_MS = { questions: 18_000, score: 10_000, report: 18_000 }

export type ScoredAnswer = {
  position: number; type: QuestionType; question: string; answer: string; score: number; tip: string
}

export type ReportEvent =
  | { type: 'partial'; report: DeepPartial<Report> }
  | { type: 'reset' }
  | { type: 'done'; report: Report }
  | { type: 'error' }

type Job = { jobDescription: string; level: RoleLevel }

// Thinking counts against Groq's small per-minute limit, and short answers don't need much of it.
const BRIEF = { groq: { reasoningEffort: 'low' } }

const generate = <S extends z.ZodType>(models: NamedModel[], timeoutMs: number, schema: S, prompt: Prompt) =>
  runWithFallback<z.infer<S>>(models, timeoutMs, async (model, abortSignal) => {
    const result = await generateText({ model, ...prompt, abortSignal, maxRetries: 0, providerOptions: BRIEF, output: Output.object({ schema }) })
    return schema.parse(result.output)
  })

export const generateQuestions = (input: Job & { language: Locale }, models = getModels()) =>
  generate(models, TIMEOUT_MS.questions, QuestionSetSchema, questionsPrompt(input))

export const scoreAnswer = (
  input: Job & { question: string; type: QuestionType; answer: string }, models = getModels(),
) => generate(models, TIMEOUT_MS.score, AnswerScoreSchema, scorePrompt(input))

/**
 * Streams the report as it is written. If a provider fails after showing some
 * text, a 'reset' event tells the reader to clear it before the next one starts.
 */
export async function* streamReport(
  input: Job & { answers: ScoredAnswer[] }, models = getModels(),
): AsyncGenerator<ReportEvent> {
  const prompt = reportPrompt(input)
  let shown = false

  for await (const { name, model, signal, fail } of attempts(models, TIMEOUT_MS.report)) {
    if (shown) {
      yield { type: 'reset' }
      shown = false
    }
    try {
      let streamError: unknown
      const result = streamText({
        model, ...prompt, abortSignal: signal, maxRetries: 0,
        output: Output.object({ schema: ReportSchema }),
        onError: ({ error }) => { streamError = error },
      })
      const partials = result.partialOutputStream[Symbol.asyncIterator]()
      while (true) {
        const next = await untilAborted(partials.next(), signal)
        if (next.done) break
        shown = true
        yield { type: 'partial', report: safePartial(next.value) }
      }
      if (streamError) throw streamError
      yield { type: 'done', report: ReportSchema.parse(await untilAborted(Promise.resolve(result.output), signal)) }
      return
    } catch (error) {
      fail(error)
      console.warn(`Report: ${name} failed`, error instanceof Error ? error.message : error)
    }
  }
  yield { type: 'error' }
}
