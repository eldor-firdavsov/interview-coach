import type { SupabaseClient } from '@supabase/supabase-js'

type Row = Record<string, unknown>

/** In-memory tables with the few query shapes the app uses, plus the database's own rules. */
export function fakeDb(tables: { answers?: Row[]; interview_sessions?: Row[] }) {
  const rules: Record<string, (row: Row) => boolean> = {
    answers: r => r.score == null,
    interview_sessions: r => r.status === 'in_progress',
  }
  const from = (name: 'answers' | 'interview_sessions') => {
    const rows = (tables[name] ??= [])
    const query = (rowsFor: () => Row[], change?: Row) => {
      const filters: ((r: Row) => boolean)[] = []
      const run = async () => {
        const found = rowsFor().filter(r => filters.every(f => f(r)))
        if (change) for (const r of found) Object.assign(r, change)
        return found.map(r => ({ ...r }))
      }
      const q = {
        eq: (k: string, v: unknown) => { filters.push(r => r[k] === v); return q },
        select: () => q,
        maybeSingle: async () => ({ data: (await run())[0] ?? null, error: null }),
      }
      return q
    }
    return {
      insert: async (row: Row) => {
        if (rows.some(r => r.question_id === row.question_id)) return { error: { code: '23505', message: 'duplicate' } }
        rows.push({ score: null, tip: null, provider: null, ...row })
        return { error: null }
      },
      select: () => query(() => rows),
      update: (change: Row) => query(() => rows.filter(rules[name]), change),
    }
  }
  return { from } as unknown as SupabaseClient
}
