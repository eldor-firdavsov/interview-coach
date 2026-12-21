// Checks that every configured provider can produce all three output shapes.
// Run: npm run check-models
import { generateText, Output } from 'ai'
import { runWithFallback } from '../lib/ai/fallback'
import { getModels } from '../lib/ai/providers'
import { AnswerScoreSchema, QuestionSetSchema, ReportSchema } from '../lib/ai/schemas'

async function main() {
  const checks = [
    ['questions', QuestionSetSchema, 'Write 5 interview questions for a frontend engineer at Acme.'],
    ['score', AnswerScoreSchema, 'Score this interview answer from 1 to 10 and give one tip: "I like teamwork."'],
    ['report', ReportSchema, 'Write a short interview report for a candidate who gave vague answers.'],
  ] as const
  const models = getModels()
  if (models.length === 0) throw new Error('No provider has both a key and a model. Fill in .env.local.')

  let failed = 0
  for (const named of models) {
    for (const [label, schema, prompt] of checks) {
      const start = Date.now()
      const error = await runWithFallback([named], 20_000, async (model, abortSignal) =>
        (await generateText({ model, prompt, abortSignal, maxRetries: 0, output: Output.object({ schema }) })).output,
      ).then(() => null, e => e as Error)
      if (error) failed++
      console.log(`${named.name.padEnd(11)} ${label.padEnd(10)} ${error ? `FAIL ${error.message}` : 'pass'} ${Date.now() - start} ms`)
    }
  }
  process.exitCode = failed ? 1 : 0
}
main()
