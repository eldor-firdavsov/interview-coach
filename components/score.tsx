'use client'

import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n/client'

/** A score, as large as `className` makes it. */
export function Score({ score, className }: { score: number; className?: string }) {
  const { t } = useI18n()
  return (
    <p className="whitespace-nowrap">
      <span className={cn('font-bold tracking-[-0.055em] tabular-nums', className, 'leading-[0.85]')}>{score}</span>{' '}
      <span className="ml-1.5">{t.interview.outOf}</span>
    </p>
  )
}
