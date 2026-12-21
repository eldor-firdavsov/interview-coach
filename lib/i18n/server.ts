import { notFound } from 'next/navigation'
import { lang } from 'next/root-params'
import { DICTIONARIES } from './all'
import type { ClientDictionary } from './client'
import { isLocale } from './config'
import type { Dictionary } from './en'

/** The visitor's language and its texts, for pages rendered on the server. */
export async function getI18n() {
  const locale = await lang()
  if (!isLocale(locale)) notFound()
  return { locale, t: DICTIONARIES[locale] }
}

/** What the browser needs: everything except the long privacy text. */
export function clientTexts(t: Dictionary): ClientDictionary {
  const texts: Partial<Dictionary> = { ...t }
  delete texts.privacy
  return texts as ClientDictionary
}
