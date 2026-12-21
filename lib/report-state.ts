import type { DeepPartial } from 'ai'
import type { ReportEvent } from '@/lib/ai/coach'
import type { Report } from '@/lib/ai/schemas'

export type ReportState = { report: DeepPartial<Report>; status: 'streaming' | 'done' | 'error' }

export const START: ReportState = { report: {}, status: 'streaming' }

export function reduceReport(state: ReportState, event: ReportEvent): ReportState {
  switch (event.type) {
    case 'partial': return { report: event.report, status: 'streaming' }
    case 'reset': return START
    case 'done': return { report: event.report, status: 'done' }
    case 'error': return { ...state, status: 'error' }
  }
}
