'use client'

import Image, { type StaticImageData } from 'next/image'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import type { RoomOptions } from './scene'

// Fonts arrive in parts, one per alphabet. This asks for the Latin, Cyrillic and Uzbek ones, if the font has them.
const LETTERS = 'AaЯяʻ'

type Props = Pick<RoomOptions, 'layout' | 'posting' | 'motion' | 'notes'> & {
  /** Shown instead of the moving room when a visitor prefers no motion or their device can't draw it. */
  picture: StaticImageData
  className?: string
}

/** The interview room. It is decoration: everything it shows is also written on the page. */
export function Room({ picture, className, ...options }: Props) {
  const holder = useRef<HTMLDivElement>(null)
  const latest = useRef(options)
  const [state, setState] = useState<'loading' | 'live' | 'picture'>('loading')

  useLayoutEffect(() => { latest.current = options })

  // Next.js hides pages instead of removing them, so leaving stops the room and coming back starts it again.
  useEffect(() => {
    let left = false
    let stop = () => {}
    const showPicture = () => {
      stop()
      stop = () => {}
      if (!left) setState('picture')
    }

    async function start() {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return showPicture()
      const styles = getComputedStyle(document.documentElement)
      const fonts = { display: styles.getPropertyValue('--font-display'), text: styles.getPropertyValue('--font-body') }
      const [{ startRoom }] = await Promise.all([
        import('./scene'),
        document.fonts.load(`800 90px ${fonts.display}`, LETTERS),
        document.fonts.load(`600 40px ${fonts.text}`, LETTERS),
        document.fonts.load(`400 30px ${fonts.text}`, LETTERS),
      ])
      if (left) return
      const { layout, posting } = latest.current
      stop = startRoom({
        container: holder.current!, fonts, layout, posting,
        motion: dt => latest.current.motion(dt),
        notes: () => latest.current.notes(),
        onReady: () => { if (!left) setState('live') },
        onFail: showPicture,
      })
    }

    start().catch(error => {
      console.error(error)
      showPicture()
    })
    return () => {
      left = true
      stop()
      setState('loading')
    }
  }, [])

  return (
    <div aria-hidden data-room={state} className={cn('overflow-hidden bg-room', className)}>
      {state === 'picture' && <Image src={picture} alt="" fill sizes="100vw" className="object-cover object-[68%_50%]" />}
      <div ref={holder} className={cn('absolute inset-0 transition-opacity duration-700', state !== 'live' && 'opacity-0')} />
    </div>
  )
}
