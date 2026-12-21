'use client'

import { useI18n } from '@/lib/i18n/client'

/** Ten squares, filled with highlighter up to the score. */
export function ScoreStrip({ score, large = false }: { score: number; large?: boolean }) {
  const { t } = useI18n()
  return (
    <div className="flex items-center gap-3">
      <span className={large ? 'font-heading text-7xl font-extrabold tracking-tight tabular-nums' : 'font-heading text-3xl font-extrabold tabular-nums'}>
        {score}<span className="sr-only"> {t.interview.outOf}</span>
      </span>
      <span aria-hidden className="flex gap-0.5">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={`${large ? 'h-9 w-3 sm:w-4' : 'h-5 w-2'} border border-foreground/60 ${i < score ? 'bg-marker' : ''}`}
          />
        ))}
      </span>
    </div>
  )
}
