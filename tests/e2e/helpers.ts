import { expect, test as base, type Page } from '@playwright/test'
import { TEXTS } from '@/lib/ai/mock'

/** The stand-in AI's tip on the answer to question `n`, in English. */
/** Waits until the whole report has been written and saved. */
export const reportWritten = (page: Page) => expect(page.locator('[aria-busy="false"]').getByText('Clear answers that need more evidence.')).toBeVisible({ timeout: 15_000 })

export const tipFor = (n: number) => TEXTS.en.tips[n - 1]

/** Gives a page its own IP address, so tests don't use up each other's daily guest limit. */
export async function ownAddress(page: Page) {
  const ip = `test-${crypto.randomUUID()}`
  await page.route('**/api/interviews', route => route.continue({ headers: { ...route.request().headers(), 'x-forwarded-for': ip } }))
}

export const test = base.extend({
  page: async ({ page }, provide) => {
    await ownAddress(page)
    await provide(page)
  },
})

export async function start(page: Page, sample = 'Frontend engineer') {
  await page.goto('/interview/new')
  await page.getByRole('button', { name: sample }).click()
  await page.getByRole('button', { name: 'Start interview' }).click()
  await expect(page.getByText('Question 1 of 5')).toBeVisible()
}

export async function answerAll(page: Page, expectReport = true) {
  for (let n = 1; n <= 5; n++) {
    await expect(page.getByText(`Question ${n} of 5`)).toBeVisible()
    await page.getByLabel('Your answer').fill(`This is my answer to question ${n}.`)
    await page.getByRole('button', { name: 'Submit answer' }).click()
    await expect(page.getByText(tipFor(n))).toBeVisible()
    if (n < 5) await page.getByRole('button', { name: 'Next question' }).click()
  }
  await page.getByRole('link', { name: 'See your report' }).click()
  if (expectReport) await reportWritten(page)
}

const INBOX = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324'

/** The sign-in link from the newest email to this address in the local test inbox. */
export async function emailedLink(address: string): Promise<string> {
  let link = ''
  await expect(async () => {
    const found = await (await fetch(`${INBOX}/api/v1/search?query=${encodeURIComponent(`to:"${address}"`)}`)).json()
    const message = await (await fetch(`${INBOX}/api/v1/message/${found.messages[0].ID}`)).json()
    link = message.HTML.match(/href="([^"]+)"/)[1].replaceAll('&amp;', '&')
  }).toPass({ timeout: 10_000 })
  return link
}
