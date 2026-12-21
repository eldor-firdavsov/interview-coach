/** The lowest-scoring answer. A tie goes to the earliest question. */
export function weakest<T extends { position: number; score: number }>(answers: T[]): T {
  return [...answers].sort((a, b) => a.score - b.score || a.position - b.position)[0]
}
