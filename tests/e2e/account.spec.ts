import { expect, type Page } from '@playwright/test'
import { answerAll, emailedLink, ownAddress, start, test } from './helpers'

async function signIn(page: Page, email: string) {
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Email me a sign-in link' }).click()
  await expect(page.getByText('Check your email')).toBeVisible()
  await page.goto(await emailedLink(email))
}

test('guest interviews follow the visitor into a new account, then into an existing one', async ({ page, browser }) => {
  const email = `visitor-${Date.now()}@example.com`
  await start(page)
  await answerAll(page)
  const report = page.url()
  await page.getByRole('link', { name: 'Sign in to save this and track your progress' }).click()
  await signIn(page, email)
  await expect(page).toHaveURL(report) // Back where they were, now with an account.
  await page.getByRole('link', { name: 'See all your interviews' }).click()
  await expect(page.getByRole('heading', { name: 'Your interviews' })).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await expect(page.getByText('Finish two interviews to see your trend.')).toBeVisible()

  // The same person as a new guest, in another browser.
  const second = await (await browser.newContext()).newPage()
  await ownAddress(second)
  await start(second)
  await answerAll(second)
  await second.getByRole('link', { name: 'Sign in to save this and track your progress' }).click()
  await signIn(second, email)
  await expect(second.getByRole('heading', { name: 'Practice next' })).toBeVisible()
  await second.goto('/dashboard')
  await expect(second.getByRole('main').getByRole('listitem')).toHaveCount(2)
  await expect(second.getByRole('heading', { name: 'Score over time' })).toBeVisible()
  await expect(second.getByText('Finish two interviews')).toHaveCount(0)
  await second.screenshot({ path: 'test-results/dashboard.png', fullPage: true })

  await second.getByRole('button', { name: 'Sign out' }).click()
  await expect(second).toHaveURL('/')
  await second.goto('/dashboard')
  await expect(second).toHaveURL(/\/sign-in/)
})
