'use client'

import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile'
import { useRef, useState } from 'react'
import { useI18n } from '@/lib/i18n/client'

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

/**
 * Invisible bot check. Render `widget` in the form, wait for `ready`, and call
 * `takeToken` once per sign-in attempt. Does nothing when no site key is set.
 */
export function useTurnstile() {
  const { locale } = useI18n()
  const ref = useRef<TurnstileInstance>(null)
  const [token, setToken] = useState<string>()
  const [failed, setFailed] = useState(false)

  return {
    ready: !siteKey || token !== undefined,
    failed,
    takeToken() {
      const current = token
      if (siteKey) { // Tokens work once, so fetch another for the next attempt.
        setToken(undefined)
        ref.current?.reset()
      }
      return current
    },
    widget: siteKey ? (
      <Turnstile
        ref={ref}
        siteKey={siteKey}
        options={{ appearance: 'interaction-only', language: locale === 'uz' ? 'auto' : locale }}
        onSuccess={t => { setFailed(false); setToken(t) }}
        onExpire={() => { setToken(undefined); ref.current?.reset() }}
        onError={() => setFailed(true)}
      />
    ) : null,
  }
}
