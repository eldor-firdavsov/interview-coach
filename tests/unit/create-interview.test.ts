import type { SupabaseClient } from '@supabase/supabase-js'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { answering, broken } from './models'

const mocks = vi.hoisted(() => ({ db: null as unknown, user: null as unknown, models: [] as unknown[] }))
vi.mock('@/lib/db/client-server', () => ({ createServerSupabase: async () => mocks.db, getUser: async () => mocks.user }))
vi.mock('@/lib/ai/providers', () => ({ getModels: () => mocks.models }))
vi.mock('@/lib/ip', () => ({ hashIp: () => 'hash' }))

import { POST } from '@/app/api/interviews/route'
import { startInterview } from '@/lib/db/interviews'

const questions = ['behavioral', 'behavioral', 'technical', 'technical', 'role_fit'].map((type, i) => ({ type, text: `Q${i + 1}?` }))
const input = { jobDescription: 'Build maps. '.repeat(12), level: 'mid' as const, language: 'ru' as const, ipHash: 'hash' }

let log: string[]
let asked: string
let sent: Record<string, Record<string, unknown>>
const fakeDb = (limit?: string) => ({
  rpc: async (name: string, args: Record<string, unknown>) => {
    log.push(name)
    sent[name] = args
    if (name === 'reserve_session') return limit ? { data: null, error: { message: limit } } : { data: 'usage-1', error: null }
    return { data: name === 'create_interview' ? 'interview-1' : null, error: null }
  },
}) as unknown as SupabaseClient

beforeEach(() => {
  log = []; sent = {}
  const model = answering('gemini', { jobTitle: 'Dev', company: 'Acme', questions })
  const original = model.model.doGenerate.bind(model.model)
  model.model.doGenerate = async options => { log.push('ai'); asked = JSON.stringify(options.prompt); return original(options) }
  mocks.models = [model]
  mocks.db = fakeDb()
  mocks.user = { id: 'u1', isGuest: true }
})

describe('startInterview', () => {
  test('reserves first, then writes questions, then saves them in order', async () => {
    expect(await startInterview(fakeDb(), input)).toEqual({ ok: true, id: 'interview-1' })
    expect(log).toEqual(['reserve_session', 'ai', 'create_interview'])
    expect(sent.create_interview).toMatchObject({ p_usage_id: 'usage-1', p_job_title: 'Dev', p_questions: questions })
  })

  test.each([
    ['limit_guest', 'limit_guest'], ['limit_ip', 'limit_ip'], ['limit_user', 'limit_user'], ['limit_global', 'busy'],
  ])('%s stops before the AI is called', async (raised, error) => {
    expect(await startInterview(fakeDb(raised), input)).toEqual({ ok: false, error })
    expect(log).toEqual(['reserve_session'])
  })

  test('gives the reservation back when every provider fails', async () => {
    mocks.models = [broken('gemini'), broken('groq')]
    expect(await startInterview(fakeDb(), input)).toEqual({ ok: false, error: 'busy' })
    expect(log).toEqual(['reserve_session', 'release_session'])
    expect(sent.release_session).toEqual({ p_usage_id: 'usage-1' })
  })
})

describe('a failure that is not about the AI', () => {
  test('keeps the reservation, so repeating it cannot buy free AI calls', async () => {
    const db = fakeDb()
    const rpc = db.rpc.bind(db)
    db.rpc = ((name: string, args: Record<string, unknown>) => name === 'create_interview'
      ? (log.push(name), Promise.resolve({ data: null, error: new Error('check violation') }))
      : rpc(name, args)) as unknown as typeof db.rpc
    await expect(startInterview(db, input)).rejects.toThrow('check violation')
    expect(log).toEqual(['reserve_session', 'ai', 'create_interview'])
  })
})

describe('POST /api/interviews', () => {
  const post = (body: unknown) => POST(new Request('http://test/api/interviews', { method: 'POST', body: JSON.stringify(body) }))

  test('the chosen language reaches the AI, and only known languages are accepted', async () => {
    expect((await post(input)).status).toBe(201)
    expect(asked).toContain('in Russian')
    expect((await post({ ...input, language: 'xx' })).status).toBe(400)
  })

  test.each([99, 12_001])('a %i-character description is refused', async length => {
    const res = await post({ jobDescription: 'x'.repeat(length), level: 'mid' })
    expect(res.status).toBe(400)
    expect(log).toEqual([])
  })

  test('emoji count once, as they do in the database', async () => {
    expect((await post({ jobDescription: '🚌'.repeat(50), level: 'mid' })).status).toBe(400)
    expect((await post({ jobDescription: '🚌'.repeat(100), level: 'mid' })).status).toBe(201)
  })

  test('characters the database cannot store are removed before counting', async () => {
    expect((await post({ jobDescription: 'x'.repeat(99) + '\0', level: 'mid' })).status).toBe(400)
    await post({ jobDescription: 'x'.repeat(100) + '\0\ud800', level: 'mid' })
    expect(sent.create_interview.p_job_description).toBe('x'.repeat(100) + '\ufffd')
  })

  test('padding does not make a short description valid', async () => {
    expect((await post({ jobDescription: 'x'.repeat(50) + ' '.repeat(100), level: 'mid' })).status).toBe(400)
  })

  test('someone with no session is refused', async () => {
    mocks.user = null
    expect((await post(input)).status).toBe(401)
    expect(log).toEqual([])
  })

  test('success and limits map to status codes', async () => {
    const ok = await post(input)
    expect(ok.status).toBe(201)
    expect(await ok.json()).toEqual({ id: 'interview-1' })
    mocks.db = fakeDb('limit_guest')
    const limited = await post(input)
    expect(limited.status).toBe(429)
    expect(await limited.json()).toEqual({ error: 'limit_guest' })
    mocks.db = fakeDb('limit_global')
    expect((await post(input)).status).toBe(503)
  })
})
