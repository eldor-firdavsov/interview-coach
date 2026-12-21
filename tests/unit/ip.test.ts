import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { hashIp } from '@/lib/ip'

beforeEach(() => { vi.stubEnv('APP_SECRET', 'a-secret-that-is-at-least-32-characters') })
afterEach(() => vi.unstubAllEnvs())
const from = (ip?: string) => hashIp(new Headers(ip ? { 'x-forwarded-for': ip } : {}))

test('the same address always gives the same hash', () => {
  expect(from('203.0.113.9')).toBe(from('203.0.113.9, 10.0.0.1'))
  expect(from('203.0.113.9')).not.toBe(from('203.0.113.8'))
})
test("the hash doesn't reveal the address", () => expect(from('203.0.113.9')).toMatch(/^[0-9a-f]{64}$/))
test('the hash depends on the secret', () => {
  const before = from('203.0.113.9')
  vi.stubEnv('APP_SECRET', 'another-secret-of-at-least-32-characters')
  expect(from('203.0.113.9')).not.toBe(before)
})
test('a missing address still gives a stable value', () => expect(from()).toBe(from()))
test('a missing or short secret is refused', () => {
  vi.stubEnv('APP_SECRET', 'placeholder')
  expect(() => from('203.0.113.9')).toThrow(/APP_SECRET/)
})
