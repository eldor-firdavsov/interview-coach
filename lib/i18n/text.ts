import type { Locale } from './config'

/** Puts values into the {gaps} of a text. */
export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (gap, name: string) => String(values[name] ?? gap))

/** The same phrase for different amounts. Russian needs all four, English two, Uzbek one. */
export type Counted = { one?: string; few?: string; many?: string; other: string }

export const plural = (locale: Locale, forms: Counted, n: number) => {
  const form = new Intl.PluralRules(locale).select(n) as keyof Counted
  // Uzbek separates thousands the way Russian does, and every browser knows the Russian way.
  return fill(forms[form] ?? forms.other, { n: n.toLocaleString(locale === 'uz' ? 'ru' : locale) })
}
