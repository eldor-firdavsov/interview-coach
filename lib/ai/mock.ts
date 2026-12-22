import { simulateReadableStream } from 'ai'
import { MockLanguageModelV4 } from 'ai/test'
import type { AnswerScore, QuestionSet, Report } from './schemas'

type Language = 'en' | 'ru' | 'uz'
type Texts = { questions: string[]; tips: string[]; report: Omit<Report, 'overallScore'> }

export const TEXTS: Record<Language, Texts> = {
  en: {
    questions: [
      'Tell me about a time you disagreed with a teammate.', 'Tell me about a deadline you missed.',
      'How would you find the cause of a slow page?', 'How do you decide what to test?', 'Why does this role interest you?',
    ],
    tips: ['Add a number that shows the result.', 'Say what you changed afterwards.', 'Name the tool you would open first.', 'Give one example of a test you skipped.', 'Name something only this job offers.'],
    report: {
      verdict: 'Clear answers that need more evidence.',
      strengths: ['You explained your reasoning.', 'You kept to the question.'],
      weakSpots: ['Results were not measured.', 'Examples were short.'],
      strongerAnswer: 'I profiled the page first, found one slow query, and cut load time from [before] to [after].',
      practiceNext: ['Add numbers to two stories.', 'Practice a one-minute version.'],
    },
  },
  ru: {
    questions: [
      'Расскажите о случае, когда вы не согласились с коллегой.', 'Расскажите о сроке, который вы сорвали.',
      'Как бы вы искали причину медленной страницы?', 'Как вы решаете, что тестировать?', 'Чем вас привлекает эта работа?',
    ],
    tips: ['Добавьте число, которое показывает результат.', 'Скажите, что вы изменили после этого.', 'Назовите инструмент, который откроете первым.', 'Приведите пример теста, который вы пропустили.', 'Назовите то, что есть только в этой работе.'],
    report: {
      verdict: 'Понятные ответы, которым не хватает доказательств.',
      strengths: ['Вы объясняли ход своих мыслей.', 'Вы отвечали именно на вопрос.'],
      weakSpots: ['Результаты не были измерены.', 'Примеры были короткими.'],
      strongerAnswer: 'Сначала я профилировал страницу, нашёл один медленный запрос и сократил загрузку с [до] до [после].',
      practiceNext: ['Добавьте числа в две истории.', 'Отрепетируйте версию на одну минуту.'],
    },
  },
  uz: {
    questions: [
      'Hamkasbingiz bilan kelisha olmagan holatni aytib bering.', 'Muddatni oʻtkazib yuborgan holatingizni aytib bering.',
      'Sekin sahifaning sababini qanday topardingiz?', 'Nimani sinashni qanday hal qilasiz?', 'Bu ish sizni nimasi bilan qiziqtiradi?',
    ],
    tips: ['Natijani koʻrsatadigan raqam qoʻshing.', 'Keyin nimani oʻzgartirganingizni ayting.', 'Birinchi ochadigan vositangizni ayting.', 'Oʻtkazib yuborgan bitta sinovingizga misol keltiring.', 'Faqat shu ishda bor narsani ayting.'],
    report: {
      verdict: 'Javoblar tushunarli, lekin dalil yetishmaydi.',
      strengths: ['Fikringizni tushuntirib berdingiz.', 'Aynan savolga javob berdingiz.'],
      weakSpots: ['Natijalar oʻlchanmagan.', 'Misollar qisqa boʻldi.'],
      strongerAnswer: 'Avval sahifani tahlil qildim, bitta sekin soʻrovni topdim va yuklanishni [oldin]dan [keyin]ga qisqartirdim.',
      practiceNext: ['Ikki hikoyaga raqam qoʻshing.', 'Bir daqiqalik variantini mashq qiling.'],
    },
  },
}
const TYPES = ['behavioral', 'behavioral', 'technical', 'technical', 'role_fit'] as const
// Different on purpose, so a preview shows how scores vary. The first is the lowest.
const SCORES = [5, 8, 7, 6, 9]

/** The language a prompt asks to be answered in. Prompts mention others too (as in "вы" in Russian), so only the request itself counts. */
const languageIn = (prompt: string): Language => {
  const asked = prompt.match(/Write (?:the tip|the questions|every field of the report|the whole report, placeholders included,) in (Russian|Uzbek)/)?.[1]
  return asked === 'Russian' ? 'ru' : asked === 'Uzbek' ? 'uz' : 'en'
}

/** Which of the five questions a prompt is about, in any language. */
const questionIn = (prompt: string) => Math.max(0, ...Object.values(TEXTS).map(t => t.questions.findIndex(q => prompt.includes(q))))

export function reply(options: { responseFormat?: unknown; prompt: unknown }): string {
  const schema = JSON.stringify(options.responseFormat ?? {})
  const prompt = JSON.stringify(options.prompt)
  const texts = TEXTS[languageIn(prompt)]
  if (schema.includes('"questions"')) {
    const set: QuestionSet = { jobTitle: 'Test Engineer', company: 'Mock Co', questions: texts.questions.map((text, i) => ({ type: TYPES[i], text })) }
    return JSON.stringify(set)
  }
  if (schema.includes('"overallScore"')) return JSON.stringify({ overallScore: 7, ...texts.report } satisfies Report)
  const at = questionIn(prompt)
  return JSON.stringify({ score: SCORES[at], tip: texts.tips[at] } satisfies AnswerScore)
}

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
}
const finishReason = { unified: 'stop' as const, raw: undefined }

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
