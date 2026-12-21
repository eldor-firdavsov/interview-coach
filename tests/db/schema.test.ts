import type { PGlite } from '@electric-sql/pglite'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { addUser, asUser, createDb, type TestUser } from './harness'

const JD = 'We need an engineer. '.repeat(10)
const QUESTIONS = ['behavioral', 'behavioral', 'technical', 'technical', 'role_fit']
  .map((type, i) => ({ type, text: `Question ${i + 1}?` }))

let db: PGlite
let member: TestUser
beforeEach(async () => {
  db = await createDb()
  member = await addUser(db, { isGuest: false })
})

afterEach(() => db.close())

const reserve = (u: TestUser, ip = 'ip-a') => asUser(db, u, async tx =>
  (await tx.query<{ id: string }>('select reserve_session($1) as id', [ip])).rows[0].id)

const create = (u: TestUser, usageId: string, questions: unknown = QUESTIONS) => asUser(db, u, async tx =>
  (await tx.query<{ id: string }>('select create_interview($1, $2, $3, $4, $5, $6) as id',
    [usageId, JD, 'mid', 'Engineer', 'Acme', JSON.stringify(questions)])).rows[0].id)

const run = (u: TestUser, sql: string, params: unknown[] = []) =>
  asUser(db, u, tx => tx.query<Record<string, unknown>>(sql, params))

async function answered(u: TestUser) {
  const session = await create(u, await reserve(u))
  const q = (await run(u, 'select id from questions where session_id = $1 order by position', [session])).rows[0].id
  await run(u, 'insert into answers (question_id, answer_text) values ($1, $2)', [q, 'My answer'])
  return { session, q }
}

const seedUsage = (n: number, userId: string | null, when = 'now()') => db.query(
  `insert into usage_events (user_id, is_guest, ip_hash, consumed, created_at)
   select coalesce($1::uuid, gen_random_uuid()), false, 'seed', true, ${when} from generate_series(1, $2::int)`,
  [userId, n])

describe('row-level security', () => {
  test("a user can't read another user's data", async () => {
    await answered(member)
    const other = await addUser(db, { isGuest: false })
    for (const table of ['interview_sessions', 'questions', 'answers']) {
      expect((await run(member, `select * from ${table}`)).rows.length, table).toBeGreaterThan(0)
      expect((await run(other, `select * from ${table}`)).rows, table).toEqual([])
    }
  })

  test('sessions and questions cannot be inserted directly', async () => {
    const { session } = await answered(member)
    await expect(run(member, 'insert into interview_sessions (user_id, job_description, role_level) values ($1, $2, $3)',
      [member.id, JD, 'mid'])).rejects.toThrow(/permission denied/)
    await expect(run(member, `insert into questions (session_id, position, type, text) values ($1, 1, 'technical', 'x')`,
      [session])).rejects.toThrow(/permission denied/)
  })

  test('an interview cannot be completed without a report', async () => {
    const { session } = await answered(member)
    await expect(run(member, `update interview_sessions set status = 'completed' where id = $1`, [session])).rejects.toThrow(/row-level security/)
  })

  test('usage events are not readable', async () => {
    await expect(run(member, 'select * from usage_events')).rejects.toThrow(/permission denied/)
  })

  test('sessions cannot be deleted', async () => {
    await expect(run(member, 'delete from interview_sessions')).rejects.toThrow(/permission denied/)
  })

  test("a user can't answer another user's question", async () => {
    const session = await create(member, await reserve(member))
    const { rows } = await db.query<{ id: string }>('select id from questions where session_id = $1 limit 1', [session])
    const other = await addUser(db, { isGuest: false })
    await expect(run(other, 'insert into answers (question_id, answer_text) values ($1, $2)', [rows[0].id, 'x']))
      .rejects.toThrow(/row-level security/)
  })
})

describe('limits', () => {
  test('a guest gets two sessions', async () => {
    const guest = await addUser(db, { isGuest: true })
    await reserve(guest); await reserve(guest)
    await expect(reserve(guest)).rejects.toThrow('limit_guest')
  })

  test('guests share six sessions per address per day; members are exempt', async () => {
    for (let i = 0; i < 6; i++) await reserve(await addUser(db, { isGuest: true }))
    await expect(reserve(await addUser(db, { isGuest: true }))).rejects.toThrow('limit_ip')
    await expect(reserve(member)).resolves.toBeTruthy()
  })

  test('a member gets ten a day', async () => {
    await seedUsage(10, member.id)
    await expect(reserve(member)).rejects.toThrow('limit_user')
  })

  test("yesterday's sessions don't count for a member", async () => {
    await seedUsage(10, member.id, `now() - interval '1 day'`)
    await expect(reserve(member)).resolves.toBeTruthy()
  })

  test('everyone shares fifty a day', async () => {
    await seedUsage(49, null)
    await reserve(member)
    await expect(reserve(member)).rejects.toThrow('limit_global')
  })
})

describe('creating an interview', () => {
  test("rejects another user's reservation", async () => {
    const usage = await reserve(member)
    await expect(create(await addUser(db, { isGuest: false }), usage)).rejects.toThrow('invalid_reservation')
  })

  test('rejects a reservation that was already used', async () => {
    const usage = await reserve(member)
    await create(member, usage)
    await expect(create(member, usage)).rejects.toThrow('invalid_reservation')
  })

  test.each([4, 6])('rejects %i questions', async n => {
    const usage = await reserve(member)
    await expect(create(member, usage, [...QUESTIONS, QUESTIONS[0]].slice(0, n))).rejects.toThrow('invalid_questions')
  })

  test('stores the questions in order', async () => {
    const id = await create(member, await reserve(member))
    const { rows } = await run(member, 'select position, type, text from questions where session_id = $1 order by position', [id])
    expect(rows).toEqual(QUESTIONS.map((q, i) => ({ position: i + 1, ...q })))
  })

  test('release frees an unused reservation but not a used one', async () => {
    const [unused, used] = [await reserve(member), await reserve(member)]
    await create(member, used)
    await run(member, 'select release_session($1)', [unused])
    await run(member, 'select release_session($1)', [used])
    expect((await db.query('select id from usage_events')).rows).toEqual([{ id: used }])
  })
})

describe('answers and reports', () => {
  test('one answer per question', async () => {
    const { q } = await answered(member)
    await expect(run(member, 'insert into answers (question_id, answer_text) values ($1, $2)', [q, 'Again']))
      .rejects.toThrow(/unique/)
  })

  test('answer text cannot be changed', async () => {
    await answered(member)
    await expect(run(member, `update answers set answer_text = 'New'`)).rejects.toThrow(/permission denied/)
  })

  test('a score can be written once', async () => {
    const { q } = await answered(member)
    const score = (n: number) => run(member,
      `update answers set score = $1, tip = 't', provider = 'groq' where question_id = $2 returning score`, [n, q])
    expect((await score(7)).rows).toEqual([{ score: 7 }])
    expect((await score(10)).rows).toEqual([])
  })

  test('a completed report cannot be changed', async () => {
    const { session } = await answered(member)
    const finish = (n: number) => run(member, `update interview_sessions set report = '{}', overall_score = $1,
      status = 'completed', completed_at = now() where id = $2 returning overall_score`, [n, session])
    expect((await finish(6)).rows).toEqual([{ overall_score: 6 }])
    expect((await finish(10)).rows).toEqual([])
  })
})

test('ping works without signing in', async () => {
  const result = await db.transaction(async tx => {
    await tx.exec('set local role anon')
    return tx.query('select ping() as ok')
  })
  expect(result.rows).toEqual([{ ok: 1 }])
})
