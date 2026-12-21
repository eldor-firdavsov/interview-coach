import 'server-only'
import { createHmac } from 'node:crypto'

/** Keyed hash with the app's own secret. `purpose` keeps different uses apart. */
export function hmac(purpose: string, value: string): string {
  const secret = process.env.APP_SECRET
  if (!secret || secret.length < 32) throw new Error('APP_SECRET must be set to at least 32 characters')
  return createHmac('sha256', secret).update(`${purpose}:${value}`).digest('hex')
}
