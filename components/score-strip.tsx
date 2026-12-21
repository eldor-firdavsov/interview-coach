/** Ten squares, filled with highlighter up to the score. */
export function ScoreStrip({ score, large = false }: { score: number; large?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className={large ? 'text-6xl font-bold tracking-tight tabular-nums' : 'text-2xl font-bold tabular-nums'}>
        {score}<span className="sr-only"> out of 10</span>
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
