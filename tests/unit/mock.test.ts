import { describe, expect, it } from 'vitest'
import { reply } from '@/lib/ai/mock'

const ask = (kind: 'questions' | 'score' | 'report', prompt: string) => JSON.parse(reply({
  responseFormat: { schema: { properties: kind === 'questions' ? { questions: {} } : kind === 'report' ? { overallScore: {} } : { score: {} } } },
  prompt,
}))

describe('the stand-in AI used for previews and tests', () => {
  it('writes every question in the language asked for', () => {
    const { questions } = ask('questions', 'Write the questions in Uzbek, using the Latin alphabet')
    expect(questions.map((q: { text: string }) => q.text).join(' ')).not.toMatch(/\b(the|you|how|why)\b/i)
  })
  it('gives answers different scores', () => {
    const scores = ['Tell me about a time you disagreed with a teammate.', 'Tell me about a deadline you missed.', 'Sekin sahifaning sababini qanday topardingiz?'].map(q => ask('score', `Question: ${q}`).score)
    expect(new Set(scores).size).toBe(3)
  })
  it('writes tips and the report in the interview language', () => {
    expect(ask('score', 'Write the tip in Russian, even if')).toHaveProperty('tip', expect.stringMatching(/[а-я]/))
    expect(ask('report', 'Write the whole report, placeholders included, in Uzbek, using').verdict).not.toMatch(/\b(the|and)\b/)
  })
})

describe('the stand-in AI reads the real prompts', () => {
  it('answers an English score prompt in English, though the prompt mentions Russian and Uzbek', async () => {
    const { scorePrompt } = await import('@/lib/ai/prompts')
    const p = scorePrompt({ jobDescription: 'Build maps', level: 'mid', question: 'Tell me about a deadline you missed.', type: 'behavioral', answer: 'Yes' })
    expect(JSON.parse(reply({ responseFormat: { score: {} }, prompt: [p.instructions, p.prompt] }))).toEqual({ score: 8, tip: 'Say what you changed afterwards.' })
  })
})
