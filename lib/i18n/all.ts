import type { Locale } from './config'
import { en, type Dictionary } from './en'
import { ru } from './ru'
import { uz } from './uz'

export const DICTIONARIES: Record<Locale, Dictionary> = { en, ru, uz }
