import { ScoreStrip } from './score-strip'

/** The candidate's words, with the coach's score and tip in the margin. */
export function MarkedAnswer({ text, score, tip }: { text: string; score: number; tip: string }) {
  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_15rem] md:gap-8">
      <p className="text-lg leading-relaxed wrap-anywhere whitespace-pre-wrap">
        {text}
      </p>
      <div className="border-l-4 border-primary pl-4">
        <ScoreStrip score={score} />
        <p className="mt-2 font-medium text-primary">{tip}</p>
      </div>
    </div>
  )
}
