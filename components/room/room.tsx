'use client'

import Image, { type StaticImageData } from 'next/image'
import { createContext, type ReactNode, type RefObject, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { clearArea } from './frame'
import { blend, mix, type Motion, SEATED, smooth } from './motion'
import morning from './pictures/morning.webp'
import type { Posting } from './scene'
import type { Sheet } from './sheet'

/** What a page shows in the room behind it. */
export type RoomView = {
  /** Shown instead of the moving room when a visitor prefers no motion or their device can't draw it. */
  picture: StaticImageData
  posting: Posting
  motion: (dt: number) => Motion
  /** The pages of notes, one per question. `current` is the one being written. */
  notes: () => { sheets: Sheet[]; current: number }
  /** The sheet the camera keeps clear of. */
  sheet?: RefObject<HTMLElement | null>
  /** From 0 to 1, how far the view has turned down to the table, so the whole window shows it. */
  lookDown?: () => number
}

const nothing: RoomView = {
  picture: morning, posting: { title: '', company: null }, motion: () => ({ ...SEATED, shot: 0, sit: 0 }),
  notes: () => ({ sheets: [{ heading: '', outOf: '', score: null, tip: '' }], current: 0 }),
}

const Enter = createContext<(view: RefObject<RoomView>) => void>(() => {})

/** Shows this page's view of the room. The camera walks there from wherever the last page left it. */
export function useRoom(view: RoomView) {
  const enter = useContext(Enter)
  const latest = useRef(view)
  useLayoutEffect(() => { latest.current = view })
  // Next.js hides pages instead of removing them, and runs this again when one comes back.
  useEffect(() => enter(latest), [enter, view.picture])
}

/** The interview room behind every page. It is decoration: everything it shows is also written on the page. */
export function RoomStage({ children }: { children: ReactNode }) {
  const holder = useRef<HTMLDivElement>(null)
  const view = useRef<RefObject<RoomView>>({ current: nothing })
  const shown = useRef<Motion>(undefined)
  const walk = useRef({ from: SEATED, time: 1 })
  const [picture, setPicture] = useState(morning)
  const [state, setState] = useState<'loading' | 'live' | 'picture'>('loading')

  const enter = useCallback((next: RefObject<RoomView>) => {
    if (view.current !== next && shown.current) walk.current = { from: shown.current, time: 0 }
    view.current = next
    setPicture(next.current.picture)
  }, [])

  useEffect(() => {
    let left = false
    let stop = () => {}
    const showPicture = () => {
      stop()
      stop = () => {}
      if (!left) setState('picture')
    }
    const sheet = () => view.current.current.sheet?.current?.getBoundingClientRect()

    async function start() {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return showPicture()
      const font = getComputedStyle(document.body).fontFamily
      const hand = getComputedStyle(document.documentElement).getPropertyValue('--font-hand')
      // Fonts arrive in parts, one per alphabet: this asks for the Latin, Cyrillic and Uzbek ones.
      const [{ startRoom }] = await Promise.all([import('./scene'), document.fonts.load(`700 90px ${hand}`, 'AaЯяʻ8')])
      if (left) return
      stop = startRoom({
        container: holder.current!, fonts: { display: hand, text: font },
        posting: () => view.current.current.posting,
        notes: () => view.current.current.notes(),
        motion: dt => {
          const now = view.current.current.motion(dt)
          const { from } = walk.current
          const time = walk.current.time = Math.min(1, walk.current.time + dt / 1.3)
          return shown.current = time < 1 ? blend(from, now, smooth(0, 1, time)) : now
        },
        clear: () => {
          const box = sheet()
          // Where the sheet lies before scrolling, so reading on doesn't move the camera.
          const area = box && clearArea(innerWidth, innerHeight, { left: box.left, right: box.right, top: box.top + scrollY })
          const down = view.current.current.lookDown?.() ?? 0
          return area && { x: mix(area.x, 0, down), y: mix(area.y, 0, down), width: mix(area.width, 1, down), height: mix(area.height, 1, down) }
        },
        covered: () => {
          const box = sheet()
          return !!box && box.top < 0 && box.bottom > innerHeight && box.width > innerWidth * 0.93
        },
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
    <Enter value={enter}>
      <div aria-hidden data-room={state} className="fixed inset-0 -z-10 overflow-hidden bg-room">
        {state === 'picture' && (
          <Image key={picture.src} src={picture} alt="" fill sizes="100vw" className="animate-in object-cover object-[62%_30%] duration-700 fade-in" />
        )}
        <div ref={holder} className={cn('absolute inset-0 transition-opacity duration-700', state !== 'live' && 'opacity-0')} />
      </div>
      {children}
    </Enter>
  )
}
