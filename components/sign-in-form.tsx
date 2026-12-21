'use client'

import { useState, type FormEvent } from 'react'
import { prepareSignIn } from '@/app/sign-in/actions'
import { useTurnstile } from '@/components/turnstile'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { createBrowserSupabase } from '@/lib/db/client-browser'

const emailEnabled = process.env.NEXT_PUBLIC_EMAIL_SIGNIN === '1'

export function SignInForm({ next }: { next: string }) {
  const turnstile = useTurnstile()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [failed, setFailed] = useState(false)

  async function attempt(work: () => Promise<{ error: unknown }>) {
    setBusy(true)
    setFailed(false)
    try {
      const { error } = await work()
      if (error) throw error
      return true
    } catch (error) {
      console.error(error)
      setFailed(true)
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
      setSent(true)
      setBusy(false)
    }
  }

  if (sent) {
    return <p role="status" className="border-l-4 border-marker bg-card p-4 text-lg">Check your email and open the link in this browser.</p>
  }
  return (
    <div className="space-y-6">
      <Button className="h-12 w-full text-base" disabled={busy} onClick={google}>Continue with Google</Button>
      {emailEnabled && (
        <form onSubmit={sendLink} className="space-y-3 border-t border-border pt-6">
          <Label htmlFor="email" className="text-base">Email</Label>
          <input
            id="email" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}
            className="h-12 w-full rounded-md border border-input bg-card px-3 text-base"
          />
          {turnstile.widget}
          <Button type="submit" variant="outline" className="h-12 w-full text-base" disabled={busy || !turnstile.ready}>
            Email me a sign-in link
          </Button>
        </form>
      )}
      {failed && <p role="alert" className="text-destructive">Sign-in didn&apos;t start. Check your connection and try again.</p>}
    </div>
  )
}
