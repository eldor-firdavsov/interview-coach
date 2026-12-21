'use client'

import Link from 'next/link'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { StartForm, type StartState } from '@/components/start-form'
import type { Example } from '@/lib/example-report'
import { useI18n } from '@/lib/i18n/client'
import type { Sample } from '@/lib/samples'
import { clamp, follow, mix, SEATED, smooth, storyAt, takeSeat } from './motion'
import morning from './pictures/morning.webp'
import { useRoom } from './room'
import { sheetsFor } from './sheet'

const STEPS = 4

function Step({ title, text }: { title: string; text: ReactNode }) {
  return (
    <section data-step className="pointer-events-none min-h-[170svh] motion-reduce:min-h-svh md:block max-md:flex max-md:flex-col max-md:justify-end">
      <div className="story-text sticky bottom-0 px-5 pt-24 pb-10 max-md:bg-linear-to-t max-md:from-room max-md:from-65% max-md:to-transparent md:top-[24svh] md:bottom-auto md:max-w-[34rem] md:p-0">
        <h2 className="text-4xl leading-[1.05] md:text-[clamp(2.6rem,4.6vw,4rem)]">{title}</h2>
        <p className="mt-4 max-w-[24em] text-xl leading-normal">{text}</p>
      </div>
    </section>
  )
}

/** The first screen is where an interview starts. Scrolling on walks the visitor through one, from morning to five notes at night. */
export function HomeStory({ example, samples }: { example: Pick<Example, 'jobTitle' | 'company' | 'questions'>; samples: Sample[] }) {
  const { t } = useI18n()
  const [arrive, ...steps] = t.home.steps
  const [form, setForm] = useState<StartState>({ ready: false, level: 'mid', busy: false })
  const sheets = useMemo(
    () => sheetsFor(t.interview, example.questions).map((sheet, i) => (i === 2 ? { ...sheet, note: t.home.note } : sheet)),
    [t, example],
  )
  const story = useRef<HTMLDivElement>(null)
  const seen = useRef(0)
  const now = useRef({ ...SEATED, shot: 0, sit: 0 })

  // Which step the page is scrolled to, and how far toward the next.
  const scrolled = () => {
    const tops = [...story.current?.querySelectorAll('[data-step]') ?? []].map(step => step.getBoundingClientRect().top)
    const at = tops.findLastIndex(top => top <= 1)
    if (at < 0) return 0
    return at < STEPS ? at + clamp(-tops[at] / (tops[at + 1] - tops[at])) : STEPS
  }

  useRoom({
    picture: morning, posting: { title: example.jobTitle, company: example.company },
    motion: dt => {
      seen.current = mix(seen.current, scrolled(), 1 - Math.exp(-6 * dt))
      // A posting in the form gets the visitor a seat, as long as they are looking at it.
      const starting = (form.ready || form.busy) && seen.current < 0.15
      return now.current = starting ? takeSeat(now.current, form, dt) : follow(now.current, storyAt(seen.current / STEPS), dt)
    },
    notes: () => ({ sheets, current: 2 }),
  })

  useEffect(() => {
    const texts = [...story.current!.querySelectorAll<HTMLElement>('.story-text')]
    // Each text gives way to the next, so two never overlap.
    const fade = () => {
      const at = scrolled()
      texts.forEach((text, i) => { text.style.opacity = String(1 - smooth(0.3, 0.48, Math.abs(at - i - 1))) })
    }
    fade()
    addEventListener('scroll', fade, { passive: true })
    addEventListener('resize', fade)
    return () => {
      removeEventListener('scroll', fade)
      removeEventListener('resize', fade)
    }
  }, [])

  return (
    <div ref={story} className="relative text-white">
      <div aria-hidden className="shade pointer-events-none absolute inset-x-0 top-0 -z-10 h-svh md:fixed" />
      <div className="mx-auto max-w-[1360px] md:px-10">
        <section data-step id="start" className="flex min-h-svh flex-col justify-between gap-8 px-2 pt-22 pb-2 md:px-0 md:pt-28 md:pb-9">
          <div className="max-w-[36rem] px-3 md:px-0">
            <h1 className="max-w-[8em] text-[2.75rem] leading-[1.02] md:text-[clamp(3rem,5.6vw,4.75rem)]">{arrive.title}</h1>
            <p className="mt-4 max-w-[23em] text-lg leading-normal md:mt-5 md:text-xl">{arrive.text}</p>
          </div>
          <div className="glass rise w-full max-w-[760px] p-5 text-foreground">
            <h2 className="mb-3 text-xl">{t.form.heading}</h2>
            <StartForm samples={samples} compact onChange={setForm} />
          </div>
        </section>
        {steps.map(step => <Step key={step.title} {...step} />)}
        <section data-step className="flex min-h-svh flex-col justify-end px-2 pb-2 md:px-0 md:pb-9">
          <div className="glass max-w-[560px] p-6 text-foreground md:p-8">
            <h2 className="text-3xl md:text-4xl">{t.home.formTitle}</h2>
            <p className="mt-3 text-lg text-muted-foreground">{t.home.formText}</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <a href="#start" className="prominent">{t.form.start}</a>
              <Link href="/example" className="plain">{t.home.example}</Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
