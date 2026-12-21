import type { Report } from '@/lib/ai/schemas'
import type { InterviewQuestion } from '@/lib/db/types'
import type { Locale } from '@/lib/i18n/config'
import { en } from './en'
import { ru } from './ru'
import { uz } from './uz'

export type Example = { jobTitle: string; company: string; report: Report; questions: InterviewQuestion[] }

/** A complete made-up interview for the "Frontend engineer" sample. Uses no AI. */
export const EXAMPLES: Record<Locale, Example> = { en, ru, uz }
