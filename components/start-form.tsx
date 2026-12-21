'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useLayoutEffect, useState, type FormEvent } from 'react'
import { Notice } from '@/components/notice'
import { useTurnstile } from '@/components/turnstile'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ROLE_LEVELS, type RoleLevel } from '@/lib/ai/schemas'
import { createBrowserSupabase } from '@/lib/db/client-browser'
import { useI18n } from '@/lib/i18n/client'
import { plural } from '@/lib/i18n/text'
import { useDraft } from '@/lib/i18n/use-draft'
import { JOB_DESCRIPTION, textLength } from '@/lib/limits'
import type { Sample } from '@/lib/samples'

type Problem = 'startBusy' | 'startOffline' | 'startFailed'

type Props = {
  samples: Sample[]; compact?: boolean
  /** Tells the room beside the form what is going on. */
  onChange?: (now: { ready: boolean; level: RoleLevel; busy: boolean }) => void
}

export function StartForm({ samples, compact = false, onChange }: Props) {
  const id = useId() // Next.js can keep two pages with this form in the document at once.
  const { locale, t: { form: t, notice, interview } } = useI18n()
  const router = useRouter()
  const turnstile = useTurnstile()
  const [text, setText] = useState('')
  useDraft('job', text, setText)
  const [level, setLevel] = useState<RoleLevel>('mid')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<Problem>()
  const [botNoticeRead, setBotNoticeRead] = useState(false)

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
  const ready = !tooShort && !tooLong
  useEffect(() => onChange?.({ ready, level, busy }), [onChange, ready, level, busy])

  async function start(event?: FormEvent) {
    event?.preventDefault()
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
        body: JSON.stringify({ jobDescription: text, level, language: locale }),
      })
      const body = await res.json()
      if (res.ok) return router.push(`/interview/${body.id}`)
      if (res.status === 401) { // The saved session is no longer valid, so start fresh next time.
        await supabase.auth.signOut({ scope: 'local' })
        setHasSession(false)
      }
      setProblem(body.error === 'busy' ? 'startBusy' : 'startFailed')
    } catch (error) {
      console.error(error)
      setProblem('startOffline')
    }
    setBusy(false)
  }

  return (
    <form onSubmit={start} className={compact ? 'space-y-4' : 'space-y-6'}>
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <Label htmlFor={id} className="text-base">{t.job}</Label>
          <p id={`${id}-help`} className={`text-sm ${tooLong ? 'text-destructive' : 'text-muted-foreground'}`}>
            {tooLong
              ? plural(locale, t.tooLong, length - JOB_DESCRIPTION.max)
              : length > 0 && tooShort
                ? plural(locale, t.missing, JOB_DESCRIPTION.min - length)
                : plural(locale, t.characters, length)}
          </p>
        </div>
        <Textarea
          id={id} value={text} onChange={e => setText(e.target.value)} disabled={busy}
          aria-describedby={`${id}-help`} placeholder={t.placeholder}
          className={`${compact ? 'h-36' : 'h-56'} field-sizing-fixed resize-y bg-card p-4 text-base leading-relaxed md:text-base`}
        />
        <div className="flex flex-wrap items-center gap-2 pt-1 text-sm">
          <span className="text-muted-foreground">{t.samples}</span>
          {samples.map(s => (
            <Button key={s.id} type="button" variant="outline" className="h-9" disabled={busy} onClick={() => setText(s.text)}>
              {s.label}
            </Button>
          ))}
        </div>
      </div>

      <fieldset disabled={busy}>
        <legend className="mb-2 font-medium">{t.level}</legend>
        <div className="inline-flex rounded-md border border-input bg-card p-1">
          {ROLE_LEVELS.map(value => (
            <label key={value} className="cursor-pointer rounded-sm px-4 py-2 has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-3 has-focus-visible:outline-ring">
              <input type="radio" name="level" value={value} checked={level === value} onChange={() => setLevel(value)} className="sr-only" />
              {t.levels[value]}
            </label>
          ))}
        </div>
      </fieldset>

      {!hasSession && turnstile.widget}

      <div className="space-y-3">
        <Button type="submit" className="h-12 px-6 text-base" disabled={busy || !ready || !(hasSession || turnstile.ready)}>
          {busy ? t.starting : t.start}
        </Button>
        <div aria-live="polite" className="max-w-prose">
          {busy && <p className="text-muted-foreground">{t.startingLong}</p>}
        </div>
      </div>

      {problem && (
        <Notice notice={notice[problem]} onClose={() => setProblem(undefined)}>
          <Button type="button" className="h-12 px-6 text-base" onClick={() => void start()}>{interview.retry}</Button>
          {problem === 'startBusy' && <Link href="/example" className="font-semibold underline underline-offset-4">{notice.seeExample}</Link>}
        </Notice>
      )}
      {!hasSession && turnstile.failed && !botNoticeRead && <Notice notice={notice.botCheck} onClose={() => setBotNoticeRead(true)} />}
    </form>
  )
}
