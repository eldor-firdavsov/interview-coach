'use client'

import { useState, type FormEvent } from 'react'
import { prepareSignIn } from '@/lib/auth/actions'
import { Notice } from '@/components/notice'
import { useTurnstile } from '@/components/turnstile'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { createBrowserSupabase } from '@/lib/db/client-browser'
import { useI18n } from '@/lib/i18n/client'

const emailEnabled = process.env.NEXT_PUBLIC_EMAIL_SIGNIN === '1'

export function SignInForm({ next, unfinished }: { next: string; /** The last attempt didn't work out. */ unfinished: boolean }) {
  const { signIn: t, notice } = useI18n().t
  const turnstile = useTurnstile()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<'signInError' | 'signInFailed' | 'emailSent' | undefined>(unfinished ? 'signInError' : undefined)

  async function attempt(work: () => Promise<{ error: unknown }>) {
    setBusy(true)
    setMessage(undefined)
    try {
      const { error } = await work()
      if (error) throw error
      return true
    } catch (error) {
      console.error(error)
      setMessage('signInFailed')
      setBusy(false)
      return false
    }
  }

  // A guest attaches the new sign-in to their guest account, so nothing has to move.
  const google = async () => {
    await attempt(async () => {
    const { isGuest } = await prepareSignIn(next)
    const { auth } = createBrowserSupabase()
    const options = { redirectTo: `${location.origin}/auth/callback` }
    return isGuest
      ? auth.linkIdentity({ provider: 'google', options })
      : auth.signInWithOAuth({ provider: 'google', options })
    })
    setBusy(false) // So the buttons work if the visitor comes back from Google.
  }

  async function sendLink(event: FormEvent) {
    event.preventDefault()
    const ok = await attempt(async () => {
      const { isGuest } = await prepareSignIn(next)
      const { auth } = createBrowserSupabase()
      const emailRedirectTo = `${location.origin}/auth/callback`
      if (isGuest) {
        const attached = await auth.updateUser({ email }, { emailRedirectTo })
        if (attached.error?.code !== 'email_exists') return attached
      }
      return auth.signInWithOtp({ email, options: { emailRedirectTo, captchaToken: turnstile.takeToken() } })
    })
    if (ok) {
      setMessage('emailSent')
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <Button className="w-full" disabled={busy} onClick={google}>{t.google}</Button>
      {emailEnabled && (
        <form onSubmit={sendLink} className="space-y-3 border-t border-foreground/12 pt-6">
          <Label htmlFor="email">{t.email}</Label>
          <input
            id="email" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}
            className="h-12.5 w-full rounded-2xl bg-card px-4"
          />
          {turnstile.widget}
          <Button type="submit" variant="quiet" className="w-full" disabled={busy || !turnstile.ready}>
            {t.send}
          </Button>
        </form>
      )}
      {message && <Notice notice={notice[message]} onClose={() => setMessage(undefined)} />}
    </div>
  )
}
