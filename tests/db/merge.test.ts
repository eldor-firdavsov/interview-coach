import { expect, test } from 'vitest'
import { addUser, asUser, createDb } from './harness'

test("moved sessions survive deleting the guest and don't use up the member's day", async () => {
  const db = await createDb()
  const [guest, member] = [await addUser(db, { isGuest: true }), await addUser(db, { isGuest: false })]
  await asUser(db, guest, async tx => {
    const { rows } = await tx.query<{ id: string }>(`select reserve_session('ip') as id`)
    await tx.query(`select create_interview($1, $2, 'mid', null, null, $3)`,
      [rows[0].id, 'x'.repeat(100), JSON.stringify(Array(5).fill({ type: 'technical', text: 'Q?' }))])
  })
  await db.transaction(async tx => {
    await tx.exec('set local role service_role')
    await tx.query('update interview_sessions set user_id = $1 where user_id = $2', [member.id, guest.id])
  })
  await db.query('delete from auth.users where id = $1', [guest.id])

  const mine = await asUser(db, member, tx => tx.query('select id from interview_sessions'))
  expect(mine.rows).toHaveLength(1)
  const used = await db.query('select id from usage_events where user_id = $1', [member.id])
  expect(used.rows).toHaveLength(0)
})
