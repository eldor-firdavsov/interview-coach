import { z } from 'zod'
import { createServerSupabase, getUser } from '@/lib/db/client-server'
import { getInterview, submitAnswer } from '@/lib/db/interviews'
import { ANSWER, cleanText, textLength } from '@/lib/limits'

export const maxDuration = 60

const Body = z.object({
  questionId: z.uuid(),
  answer: z.string().transform(cleanText).refine(t => textLength(t) >= ANSWER.min && textLength(t) <= ANSWER.max),
})
const STATUS = { not_found: 404, out_of_order: 409, scoring_failed: 503 }

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const body = Body.safeParse(await request.json().catch(() => null))
  if (!body.success) return Response.json({ error: 'invalid_input' }, { status: 400 })

  const db = await createServerSupabase()
  if (!(await getUser(db))) return Response.json({ error: 'no_user' }, { status: 401 })
  const interview = await getInterview(db, (await params).id)
  if (!interview) return Response.json({ error: 'not_found' }, { status: 404 })

  const result = await submitAnswer(db, interview, body.data.questionId, body.data.answer)
  if (!result.ok) return Response.json({ error: result.error }, { status: STATUS[result.error] })
  return Response.json({ text: result.text, score: result.score, tip: result.tip })
}
