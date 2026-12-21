import { describe, expect, it, test } from 'vitest'
import { chooseLocale, LOCALES, splitLocale } from '@/lib/i18n/config'
import { DICTIONARIES } from '@/lib/i18n/all'
import { formatDate } from '@/lib/format-date'
import { fill, plural } from '@/lib/i18n/text'
import { EXAMPLES } from '@/lib/example-report'
import { SAMPLES } from '@/lib/samples'

describe('choosing a language', () => {
  test.each([
    ['ru', 'uz,en;q=0.5', 'ru'], // A choice beats the browser's setting.
    [undefined, 'uz-UZ,uz;q=0.9,ru;q=0.8', 'uz'],
    [undefined, 'de-DE,ru;q=0.4,en;q=0.7', 'en'],
    [undefined, 'fr', 'en'], [undefined, null, 'en'], ['xx', 'ru-RU', 'ru'],
  ])('saved %s and browser %s gives %s', (saved, header, expected) => expect(chooseLocale(saved, header)).toBe(expected))

  test.each([
    ['/', null, '/'], ['/ru', 'ru', '/'], ['/uz/interview/new', 'uz', '/interview/new'],
    ['/rust', null, '/rust'], ['/example', null, '/example'],
  ])('%s', (path, locale, rest) => expect(splitLocale(path)).toEqual({ locale, path: rest }))
})

describe('counted words', () => {
  const forms = DICTIONARIES.ru.form.characters
  it('uses the right Russian ending', () => {
    expect([1, 2, 5, 11, 21].map(n => plural('ru', forms, n))).toEqual(['1 символ', '2 символа', '5 символов', '11 символов', '21 символ'])
  })
  it('fills named gaps', () => expect(fill('Question {n} of {total}', { n: 2, total: 5 })).toBe('Question 2 of 5'))
})

const flatten = (value: unknown, path = ''): [string, string][] =>
  typeof value === 'string' ? [[path, value]]
    : Object.entries(value as object).flatMap(([key, v]) => flatten(v, `${path}.${key}`))
const gaps = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort()

describe.each(LOCALES.filter(l => l !== 'en'))('the %s translation', locale => {
  const [english, translated] = [flatten(DICTIONARIES.en), new Map(flatten(DICTIONARIES[locale]))]
  it('covers every text and keeps its gaps', () => {
    for (const [key, text] of english) {
      if (/\.(one|few|many|other)$/.test(key)) continue // Languages count differently.
      expect(translated.get(key)?.trim(), key).toBeTruthy()
      expect(gaps(translated.get(key)!), key).toEqual(gaps(text))
    }
  })
  it('has something to say before each question', () => expect(DICTIONARIES[locale].interview.says).toHaveLength(5))
  it('has the same example interview', () => {
    const [a, b] = [EXAMPLES.en, EXAMPLES[locale]]
    expect(b.report.overallScore).toBe(a.report.overallScore)
    expect(b.questions.map(q => [q.id, q.type, q.answer?.score])).toEqual(a.questions.map(q => [q.id, q.type, q.answer?.score]))
  })
  it('uses the proper Uzbek letters, or Cyrillic for Russian', () => {
    const all = JSON.stringify([DICTIONARIES[locale], EXAMPLES[locale], SAMPLES[locale]])
    if (locale === 'uz') expect(all).not.toMatch(/[oOgG]['’‘`]/)
    else expect(all).toMatch(/[а-я]/)
  })
})

test('dates and large numbers read naturally in each language', () => {
  expect(LOCALES.map(l => formatDate('2026-12-21T23:00:00Z', l))).toEqual(['Dec 21, 2026', '21 дек. 2026 г.', '21-dek, 2026'])
  expect(LOCALES.map(l => plural(l, DICTIONARIES[l].form.characters, 12_000).replace(/\s/g, ' '))).toEqual(['12,000 characters', '12 000 символов', '12 000 ta belgi'])
})
