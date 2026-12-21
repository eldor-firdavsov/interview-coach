import type { SupabaseClient } from '@supabase/supabase-js'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { mergeFromToken, mergeGuest } from '@/lib/auth/merge'
import { readMergeToken, signMergeToken } from '@/lib/auth/merge-token'
import { safeNext } from '@/lib/auth/safe-next'

const GUEST = '11111111-1111-4111-8111-111111111111'
const MEMBER = '22222222-2222-4222-8222-222222222222'
const MINUTE = 60_000

beforeEach(() => { vi.stubEnv('APP_SECRET', 'a-secret-that-is-at-least-32-characters') })
afterEach(() => vi.unstubAllEnvs())

describe('merge token', () => {
  test('gives back the guest it was signed for', () => {
    expect(readMergeToken(signMergeToken(GUEST))).toBe(GUEST)
  })
  test('rejects a swapped guest id', () => {
    expect(readMergeToken(signMergeToken(GUEST).replace(GUEST, MEMBER))).toBeNull()
  })
  test('rejects an extended expiry', () => {
    const [id, expires, signature] = signMergeToken(GUEST, 0).split('.')
    expect(readMergeToken([id, Number(expires) + 9 * 60 * MINUTE, signature].join('.'), 61 * MINUTE)).toBeNull()
  })
  test('rejects a token signed with another secret', () => {
    const token = signMergeToken(GUEST)
    vi.stubEnv('APP_SECRET', 'another-secret-of-at-least-32-characters')
    expect(readMergeToken(token)).toBeNull()
  })
  test('expires after an hour', () => {
    const token = signMergeToken(GUEST, 0)
    expect(readMergeToken(token, 59 * MINUTE)).toBe(GUEST)
    expect(readMergeToken(token, 61 * MINUTE)).toBeNull()
  })
  test.each(['', 'x', 'a.b.c', 'a.b.c.d'])('rejects garbage %j', token => expect(readMergeToken(token)).toBeNull())
})

describe('mergeGuest', () => {
  let log: string[]
  const admin = ({ anonymous = true, moveFails = false } = {}) => ({
    auth: { admin: {
      getUserById: async (id: string) => ({ data: { user: { id, is_anonymous: anonymous } }, error: null }),
      deleteUser: async (id: string) => { log.push(`delete ${id}`); return { error: null } },
    } },
    from: (table: string) => ({ update: (change: { user_id: string }) => ({ eq: async (_: string, from: string) => {
      log.push(`move ${table} ${from} to ${change.user_id}`)
      return { error: moveFails ? new Error('database down') : null }
    } }) }),
  }) as unknown as SupabaseClient
  beforeEach(() => { log = [] })

  test('does nothing when the guest account itself was upgraded', async () => {
    expect(await mergeGuest(admin(), { guestId: MEMBER, userId: MEMBER })).toBe('same_user')
    expect(log).toEqual([])
  })
  test('refuses to take sessions from a permanent account', async () => {
    expect(await mergeGuest(admin({ anonymous: false }), { guestId: GUEST, userId: MEMBER })).toBe('refused')
    expect(log).toEqual([])
  })
  test('moves the sessions, then deletes the guest', async () => {
    expect(await mergeGuest(admin(), { guestId: GUEST, userId: MEMBER })).toBe('merged')
    expect(log).toEqual([`move interview_sessions ${GUEST} to ${MEMBER}`, `delete ${GUEST}`])
  })
  test('keeps the guest when the move fails', async () => {
    await expect(mergeGuest(admin({ moveFails: true }), { guestId: GUEST, userId: MEMBER })).rejects.toThrow('database down')
    expect(log).toHaveLength(1)
  })
})

test('a missing or expired token is reported, not treated as success', async () => {
  expect(await mergeFromToken(undefined, MEMBER)).toBe('no_guest')
  expect(await mergeFromToken(signMergeToken(GUEST, 0), MEMBER)).toBe('no_guest')
})

test('only paths on this site are followed after sign-in', () => {
  expect(safeNext('/interview/1/report')).toBe('/interview/1/report')
  for (const bad of [null, '', 'https://evil.com', '//evil.com', '/\\evil.com', '/\t/evil.com', 'javascript:alert(1)']) {
    expect(safeNext(bad), String(bad)).toBe('/dashboard')
  }
})
