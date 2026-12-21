import type { Locale } from '@/lib/i18n/config'
import { en } from './en'
import { ru } from './ru'
import { uz } from './uz'

export type Sample = { id: string; label: string; text: string }

/** Made-up job postings for people who want to try the interview first. */
export const SAMPLES: Record<Locale, Sample[]> = { en, ru, uz }
