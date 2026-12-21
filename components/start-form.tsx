'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useLayoutEffect, useState, type FormEvent } from 'react'
import { useTurnstile } from '@/components/turnstile'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { RoleLevel } from '@/lib/ai/schemas'
import { createBrowserSupabase } from '@/lib/db/client-browser'
import { JOB_DESCRIPTION, textLength } from '@/lib/limits'
import { SAMPLES } from '@/lib/samples'

type Problem = 'sign_in' | 'tomorrow' | 'offline' | 'failed'
const LEVELS: { value: RoleLevel; label: string }[] = [
  { value: 'junior', label: 'Junior' }, { value: 'mid', label: 'Mid' }, { value: 'senior', label: 'Senior' },
]

export function StartForm({ compact = false }: { compact?: boolean }) {
  const id = useId() // Next.js can keep two pages with this form in the document at once.
  const router = useRouter()
  const turnstile = useTurnstile()
  const [text, setText] = useState('')
  const [level, setLevel] = useState<RoleLevel>('mid')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<Problem>()

  const [hasSession, setHasSession] = useState(false)

  // Next.js keeps this page alive, hidden, after leaving it. Coming back should find a usable form.
  useLayoutEffect(() => () => {
    setBusy(false)
    setProblem(undefined)
  }, [])

  // The bot check only guards creating a guest.
  useEffect(() => {
    void createBrowserSupabase().auth.getSession().then(({ data }) => setHasSession(data.session !== null))
  }, [])

  const length = textLength(text)
  const tooShort = length < JOB_DESCRIPTION.min
  const tooLong = length > JOB_DESCRIPTION.max

  async function start(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setProblem(undefined)
    try {
      const supabase = createBrowserSupabase()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        const { error } = await supabase.auth.signInAnonymously({ options: { captchaToken: turnstile.takeToken() } })
        if (error) throw error
      }
      const res = await fetch('/api/interviews', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jobDescription: text, level }),
      })
      const body = await res.json()
      if (res.ok) return router.push(`/interview/${body.id}`)
      if (body.error === 'busy') return router.push('/example?busy=1')
      if (res.status === 401) { // The saved session is no longer valid, so start fresh next time.
        await supabase.auth.signOut({ scope: 'local' })
        setHasSession(false)
      }
      setProblem(body.error === 'limit_user' ? 'tomorrow' : res.status === 429 ? 'sign_in' : 'failed')
    } catch (error) {
      console.error(error)
      setProblem('offline')
    }
    setBusy(false)
  }

  return (
    <form onSubmit={start} className={compact ? 'space-y-4' : 'space-y-6'}>
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <Label htmlFor={id} className="text-base">Job description</Label>
          <p id={`${id}-help`} className={`text-sm ${tooLong ? 'text-destructive' : 'text-muted-foreground'}`}>
            {tooLong
              ? `${(length - JOB_DESCRIPTION.max).toLocaleString('en')} characters too long`
              : length > 0 && tooShort
                ? `${JOB_DESCRIPTION.min - length} more characters needed`
                : `${length.toLocaleString('en')} characters`}
          </p>
        </div>
        <Textarea
          id={id} value={text} onChange={e => setText(e.target.value)} disabled={busy}
          aria-describedby={`${id}-help`} placeholder="Paste the whole posting, including duties and requirements."
          className={`${compact ? 'h-36' : 'h-72'} field-sizing-fixed resize-y bg-card p-4 text-base leading-relaxed md:text-base`}
        />
        <div className="flex flex-wrap items-center gap-2 pt-1 text-sm">
          <span className="text-muted-foreground">Or use a sample job description:</span>
          {SAMPLES.map(s => (
            <Button key={s.id} type="button" variant="outline" className="h-9" disabled={busy} onClick={() => setText(s.text)}>
              {s.label}
            </Button>
          ))}
        </div>
      </div>

      <fieldset disabled={busy}>
        <legend className="mb-2 font-medium">Role level</legend>
        <div className="inline-flex rounded-md border border-input bg-card p-1">
          {LEVELS.map(({ value, label }) => (
            <label key={value} className="cursor-pointer rounded-sm px-4 py-2 has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-3 has-focus-visible:outline-ring">
              <input type="radio" name="level" value={value} checked={level === value} onChange={() => setLevel(value)} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {!hasSession && turnstile.widget}

      <div className="space-y-3">
        <Button type="submit" className="h-12 px-6 text-base" disabled={busy || tooShort || tooLong || !(hasSession || turnstile.ready)}>
          {busy ? 'Writing your questions…' : 'Start interview'}
        </Button>
        <div aria-live="polite" className="max-w-prose">
          {busy && <p className="text-muted-foreground">Reading the job description and writing your questions…</p>}
          {!hasSession && turnstile.failed && <p className="text-destructive">The bot check didn&apos;t load. Turn off any content blocker for this page and reload it.</p>}
          {problem === 'sign_in' && (
            <p>You&apos;ve used the free guest interviews. <Link href="/sign-in?next=/interview/new" className="font-semibold text-primary underline">Sign in to keep practicing</Link>. Your past interviews come with you.</p>
          )}
          {problem === 'tomorrow' && <p>You&apos;ve reached today&apos;s limit. Come back tomorrow for more practice.</p>}
          {problem === 'offline' && <p className="text-destructive">The interview couldn&apos;t start. Check your connection and try again. Your text is still here.</p>}
          {problem === 'failed' && <p className="text-destructive">Something went wrong on our side, so the interview didn&apos;t start. Try again. Your text is still here.</p>}
        </div>
      </div>
    </form>
  )
}
