'use client'

import { createContext, type ReactNode, use } from 'react'
import type { Locale } from './config'
import type { Dictionary } from './en'

/** The long privacy text is only needed on the server. */
export type ClientDictionary = Omit<Dictionary, 'privacy'>
type I18n = { locale: Locale; t: ClientDictionary }

const Context = createContext<I18n | null>(null)

export function I18nProvider({ children, ...value }: I18n & { children: ReactNode }) {
  return <Context value={value}>{children}</Context>
}

export function useI18n(): I18n {
  const value = use(Context)
  if (!value) throw new Error('useI18n needs an I18nProvider above it')
  return value
}
