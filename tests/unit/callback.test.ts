import { NextRequest } from 'next/server'
import { beforeEach, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ oauth: 0 }))
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined, delete: () => {} }) }))
vi.mock('@/lib/db/client-server', () => ({
  createServerSupabase: async () => ({ auth: {
    signInWithOAuth: async () => { mocks.oauth++; return { data: { url: 'https://accounts.example/start' } } },
  } }),
}))
import { GET } from '@/app/auth/callback/route'

beforeEach(() => { mocks.oauth = 0 })
const land = async (query: string) =>
  (await GET(new NextRequest(`http://test/auth/callback?${query}`))).headers.get('location')

test.each(['identity_already_exists', 'email_exists'])('%s signs in to the account that already exists', async code => {
  expect(await land(`error=server_error&error_code=${code}`)).toBe('https://accounts.example/start')
  expect(mocks.oauth).toBe(1)
})

test('any other error goes back to sign-in, without looping', async () => {
  expect(await land('error=access_denied')).toBe('http://test/sign-in?error=1')
  expect(mocks.oauth).toBe(0)
})
