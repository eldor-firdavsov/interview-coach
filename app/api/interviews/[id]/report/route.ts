import { after } from 'next/server'
import type { ReportEvent } from '@/lib/ai/coach'
import { createServerSupabase, getUser } from '@/lib/db/client-server'
import { getInterview, runReport } from '@/lib/db/interviews'
import { currentPosition } from '@/lib/db/types'

export const maxDuration = 60

/** Streams report events as one JSON object per line. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const db = await createServerSupabase()
  if (!(await getUser(db))) return Response.json({ error: 'no_user' }, { status: 401 })
  const interview = await getInterview(db, (await params).id)
  if (!interview) return Response.json({ error: 'not_found' }, { status: 404 })
  if (currentPosition(interview) !== null) return Response.json({ error: 'not_finished' }, { status: 409 })

  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>()
  const writer = writable.getWriter()
  const encoder = new TextEncoder()
  const emit = (event: ReportEvent) => {
    writer.write(encoder.encode(`${JSON.stringify(event)}\n`)).catch(() => {})
  }
  const job = runReport(db, interview, emit).finally(() => writer.close().catch(() => {}))
  after(() => job) // Keeps the function alive if the tab closes.

  return new Response(readable, {
    headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' },
  })
}
