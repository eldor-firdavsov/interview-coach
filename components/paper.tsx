'use client'

import { type CSSProperties, type ElementType, type ReactNode, useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

type Props = {
  as?: ElementType; className?: string; children: ReactNode
  /** How the paper lies on the table, in degrees. */
  tilt?: number
  /** Seconds to wait after it comes into view, so papers land one after another. */
  delay?: number
}

/** A sheet of paper that is dealt onto the table when it scrolls into view. Marks drawn on it appear once it lands. */
export function Paper({ as: Tag = 'div', className, tilt = 0, delay = 0, children }: Props) {
  const paper = useRef<HTMLElement>(null)
  useEffect(() => {
    const element = paper.current!
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      element.dataset.in = ''
      seen.disconnect()
    }, { threshold: 0.15 })
    seen.observe(element)
    return () => seen.disconnect()
  }, [])
  const style = { '--tilt': `${tilt}deg`, '--delay': `${delay}s`, '--from': `${tilt > 0 ? 14 : -14}deg` } as CSSProperties
  return <Tag ref={paper} style={style} className={cn('paper deal', className)}>{children}</Tag>
}

/** A pen stroke that draws itself once its paper lands. */
export function Stroke({ d, className, delay = 0.5, viewBox = '0 0 100 100' }: { d: string; className?: string; delay?: number; viewBox?: string }) {
  return (
    <svg aria-hidden viewBox={viewBox} preserveAspectRatio="none" className={cn('pointer-events-none overflow-visible', className)}>
      <path d={d} pathLength={1} className="stroke" style={{ '--stroke-delay': `${delay}s` } as CSSProperties} />
    </svg>
  )
}

// A loose circle drawn around a score, ending past where it started.
export const CIRCLE = 'M58 8C30 4 6 22 7 50s25 46 50 44 40-22 38-48S70 2 40 9'
export const TICK = 'M8 52l26 26L92 14'
export const CROSS = 'M14 14l72 72M86 14L14 86'
