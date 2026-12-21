import { simulateReadableStream } from 'ai'
import { MockLanguageModelV4 } from 'ai/test'
import type { AnswerScore, QuestionSet, Report } from './schemas'

const questions: QuestionSet = {
  jobTitle: 'Test Engineer',
  company: 'Mock Co',
  questions: [
    { type: 'behavioral', text: 'Tell me about a time you disagreed with a teammate.' },
    { type: 'behavioral', text: 'Tell me about a deadline you missed.' },
    { type: 'technical', text: 'How would you find the cause of a slow page?' },
    { type: 'technical', text: 'How do you decide what to test?' },
    { type: 'role_fit', text: 'Why does this role interest you?' },
  ],
}
const answerScore: AnswerScore = { score: 7, tip: 'Add a number that shows the result.' }
const report: Report = {
  overallScore: 7,
  verdict: 'Clear answers that need more evidence.',
  strengths: ['You explained your reasoning.', 'You kept to the question.'],
  weakSpots: ['Results were not measured.', 'Examples were short.'],
  strongerAnswer: 'I profiled the page first, found one slow query, and cut load time from 4 s to 1 s.',
  practiceNext: ['Add numbers to two stories.', 'Practice a one-minute version.'],
}

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
}
const finishReason = { unified: 'stop' as const, raw: undefined }

const TRANSLATED = {
  'in Russian': 'Расскажите о случае, когда вы не согласились с коллегой.',
  'in Uzbek': 'Hamkasbingiz bilan kelisha olmagan holatni aytib bering.',
}

function reply(options: { responseFormat?: unknown; prompt: unknown }): string {
  const schema = JSON.stringify(options.responseFormat ?? {})
  if (schema.includes('"questions"')) {
    const asked = JSON.stringify(options.prompt)
    const text = Object.entries(TRANSLATED).find(([language]) => asked.includes(language))?.[1]
    const [first, ...rest] = questions.questions
    return JSON.stringify({ ...questions, questions: [text ? { ...first, text } : first, ...rest] })
  }
  if (schema.includes('"overallScore"')) return JSON.stringify(report)
  return JSON.stringify(answerScore)
}

/** A stand-in for every provider, used by tests (AI_MOCK=1). */
export const mockModel = () => new MockLanguageModelV4({
  doGenerate: async options => ({
    content: [{ type: 'text', text: reply(options) }], finishReason, usage, warnings: [],
  }),
  doStream: async options => ({
    stream: simulateReadableStream({
      chunkDelayInMs: 20,
      chunks: [
        { type: 'text-start', id: '1' },
        ...(reply(options).match(/.{1,40}/g) ?? []).map(delta => ({ type: 'text-delta' as const, id: '1', delta })),
        { type: 'text-end', id: '1' },
        { type: 'finish', finishReason, usage },
      ],
    }),
  }),
})
