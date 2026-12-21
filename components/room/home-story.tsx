'use client'

import Link from 'next/link'
import { type ReactNode, useEffect, useRef } from 'react'
import { StartForm } from '@/components/start-form'
import { buttonVariants } from '@/components/ui/button'
import { EXAMPLE } from '@/lib/example-report'
import { cn } from '@/lib/utils'
import { clamp, mix, smooth, storyAt } from './motion'
import morning from './pictures/morning.webp'
import { Room } from './room'
import { sheetsFor } from './sheet'

const STEPS = 4
const posting = { title: EXAMPLE.jobTitle, company: EXAMPLE.company }
const sheets = sheetsFor(EXAMPLE.questions)
sheets[2] = { ...sheets[2], note: 'You measured before changing anything, and you named the tool you would use.' }

function Step({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <section className="story-step pointer-events-none flex min-h-[170svh] flex-col justify-end md:block md:px-14">
      <div className={cn(
        'story-text sticky bottom-0 bg-room px-5 pt-6 pb-8 text-white md:top-[17svh] md:bottom-auto md:max-w-[29rem] md:bg-transparent md:p-0 [&_a]:pointer-events-auto data-gone:[&_a]:pointer-events-none',
        dark ? 'md:text-[#2b120a]' : 'md:[text-shadow:0_1px_14px_rgb(12_40_38/.6)]',
      )}>
        {children}
      </div>
    </section>
  )
}

const title = 'text-4xl leading-[0.98] md:text-[clamp(2.5rem,4.5vw,4.4rem)]'
const body = 'mt-3 max-w-[26em] text-balance md:mt-5 md:text-lg'

/** Scrolling walks the visitor through one interview, from arriving in the morning to five notes at night. */
export function HomeStory() {
  const story = useRef<HTMLDivElement>(null)
  const seen = useRef(0)

  // How far through the four steps the page is scrolled.
  const scrolled = () => {
    const root = story.current
    const form = root?.querySelector<HTMLElement>('#start')
    return root && form ? clamp(-root.getBoundingClientRect().top / form.offsetTop) : 0
  }

  useEffect(() => {
    const texts = [...story.current!.querySelectorAll<HTMLElement>('.story-text')]
    seen.current = scrolled()
    // Each text gives way to the next, so two never overlap.
    const fade = () => {
      const at = scrolled() * STEPS
      texts.forEach((text, i) => {
        const shown = 1 - smooth(0.3, 0.48, Math.abs(at - i))
        text.style.opacity = String(shown)
        text.toggleAttribute('data-gone', shown === 0) // Still there for screen readers.
      })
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
    <div ref={story} className="story relative">
      <Room
        layout="page" picture={morning} posting={posting} className="fixed inset-0"
        motion={dt => storyAt(seen.current = mix(seen.current, scrolled(), 1 - Math.exp(-4 * dt)))}
        notes={() => ({ sheets, current: 2 })}
      />
      <Step>
        <h1 className="text-[2.9rem] leading-[0.95] md:max-w-[5.4em] md:text-[clamp(3rem,6.6vw,6.5rem)]">Sit down before it counts</h1>
        <p className={body}>Practice the interview for one specific job. Paste the posting and take a seat. No sign-up needed.</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 md:mt-7">
          <a href="#start" className={cn(buttonVariants(), 'h-14 px-7 text-lg')}>Start interview</a>
          <Link href="/example" className="py-2 font-semibold underline underline-offset-4">See an example report</Link>
        </div>
      </Step>
      <Step>
        <h2 className={title}>They ask about the job you pasted</h2>
        <p className={body}>Five questions, written from its duties and skills. You answer in your own words.</p>
      </Step>
      <Step>
        <h2 className={title}>While you answer, they take notes</h2>
        <p className={body}>Every answer gets a score out of 10, based on what you actually said.</p>
      </Step>
      <Step dark>
        <h2 className={title}>Then they turn the page around</h2>
        <p className={body}>You see the score, and the one change that would improve it most.</p>
      </Step>
      <section id="start" className="relative flex min-h-svh flex-col justify-end md:justify-center md:px-14 md:py-24">
        <div className="mt-[42svh] bg-background px-5 py-7 text-foreground md:mt-0 md:max-w-[31rem] md:rounded-lg md:p-7">
          <h2 className="text-3xl md:text-4xl">Leave with all five</h2>
          <p className="mt-2 mb-5 text-muted-foreground">Your report puts the notes together and says what to practice next.</p>
          <StartForm compact />
        </div>
      </section>
    </div>
  )
}
