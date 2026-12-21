import 'server-only'
import { hmac } from './secret'

/** Vercel sets x-forwarded-for itself, so the first entry is the visitor. */
export function hashIp(headers: Headers): string {
  const ip = headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  return hmac('ip', ip)
}
