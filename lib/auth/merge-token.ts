import 'server-only'
import { timingSafeEqual } from 'node:crypto'
import { hmac } from '@/lib/secret'

const HOUR = 3_600_000

/** Proof that this browser held this guest session. Signed so it can't be forged. */
export function signMergeToken(guestId: string, now = Date.now()): string {
  const payload = `${guestId}.${now + HOUR}`
  return `${payload}.${hmac('merge', payload)}`
}

export function readMergeToken(token: string, now = Date.now()): string | null {
  const [guestId, expires, signature, ...rest] = token.split('.')
  if (!guestId || !expires || !signature || rest.length > 0) return null
  const given = Buffer.from(signature)
  const expected = Buffer.from(hmac('merge', `${guestId}.${expires}`))
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  return Number(expires) > now ? guestId : null
}
