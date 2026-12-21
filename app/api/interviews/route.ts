import { z } from 'zod'
import { ROLE_LEVELS } from '@/lib/ai/schemas'
import { createServerSupabase, getUser } from '@/lib/db/client-server'
import { startInterview } from '@/lib/db/interviews'
import { LOCALES } from '@/lib/i18n/config'
import { hashIp } from '@/lib/ip'
import { cleanText, JOB_DESCRIPTION, textLength } from '@/lib/limits'

export const maxDuration = 60

const Body = z.object({
  jobDescription: z.string().transform(cleanText)
    .refine(t => textLength(t) >= JOB_DESCRIPTION.min && textLength(t) <= JOB_DESCRIPTION.max),
  level: z.enum(ROLE_LEVELS),
  language: z.enum(LOCALES).default('en'),
})

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null))
  if (!body.success) return Response.json({ error: 'invalid_input' }, { status: 400 })

  const db = await createServerSupabase()
  if (!(await getUser(db))) return Response.json({ error: 'no_user' }, { status: 401 })

  const result = await startInterview(db, { ...body.data, ipHash: hashIp(request.headers) })
  if (result.ok) return Response.json({ id: result.id }, { status: 201 })
  return Response.json({ error: result.error }, { status: result.error === 'busy' ? 503 : 429 })
}
