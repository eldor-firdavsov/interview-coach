import type { Interview } from '@/lib/db/types'

/** An interview whose first scores are given. `null` means answered but not scored. */
export function interview(scores: (number | null)[] = []): Interview {
  return {
    id: 'i1', status: 'in_progress', jobTitle: 'Dev', company: 'Acme', jobDescription: 'Build maps', level: 'mid',
    overallScore: null, report: null, createdAt: '2026-12-21T00:00:00Z',
    questions: [1, 2, 3, 4, 5].map((position, i) => ({
      id: `q${position}`, position, type: 'technical', text: `Q${position}?`,
      answer: i < scores.length ? { text: `A${position}`, score: scores[i], tip: scores[i] === null ? null : 'Tip' } : null,
    })),
  }
}
