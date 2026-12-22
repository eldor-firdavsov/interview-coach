import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import robots from '@/app/robots'
import sitemap from '@/app/sitemap'
import { DICTIONARIES } from '@/lib/i18n/all'
import { INDEXNOW_KEY, pageAlternates, SITE } from '@/lib/site'

test('every language of a page points to itself and to the others', () => {
  expect(pageAlternates('/example', 'uz')).toEqual({
    canonical: '/uz/example',
    languages: { en: '/en/example', ru: '/ru/example', uz: '/uz/example', 'x-default': '/example' },
  })
  expect(pageAlternates('/', 'en')).toEqual({ canonical: '/en', languages: { en: '/en', ru: '/ru', uz: '/uz', 'x-default': '/' } })
})

test('the sitemap lists each public page in each language, by full address', () => {
  const urls = sitemap().map(entry => entry.url)
  expect(urls).toHaveLength(12)
  expect(urls).toContain(`${SITE}/uz`)
  expect(urls).toContain(`${SITE}/ru/interview/new`)
  expect(urls.filter(u => /dashboard|sign-in|api/.test(u))).toEqual([])
  expect(sitemap()[0].alternates?.languages?.ru).toBe(`${SITE}/ru`)
})

test('robots.txt welcomes crawlers and names the sitemap', () => {
  expect(robots()).toMatchObject({ rules: { userAgent: '*', allow: '/' }, sitemap: `${SITE}/sitemap.xml` })
})

test('titles and descriptions fit in a search result', () => {
  for (const { meta } of Object.values(DICTIONARIES)) {
    expect(meta.title.length).toBeLessThanOrEqual(65)
    expect(meta.description.length).toBeLessThanOrEqual(165)
  }
})

test('the key that lets us announce new pages to search engines is served', () => {
  expect(existsSync(`public/${INDEXNOW_KEY}.txt`)).toBe(true)
  expect(readFileSync(`public/${INDEXNOW_KEY}.txt`, 'utf8').trim()).toBe(INDEXNOW_KEY)
})
