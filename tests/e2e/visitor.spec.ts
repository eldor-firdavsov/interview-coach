import { expect } from '@playwright/test'
import { start, test } from './helpers'

test('the form works again after practice was busy', async ({ page }) => {
  await page.route('**/api/interviews', route => route.fulfill({ status: 503, json: { error: 'busy' } }), { times: 1 })
  await page.goto('/interview/new')
  await page.getByRole('button', { name: 'Data analyst' }).click()
  await page.getByRole('button', { name: 'Start interview' }).click()
  await expect(page).toHaveURL(/\/example\?busy=1/)
  await page.getByRole('link', { name: 'Practice', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Start interview' })).toBeVisible()
  await page.getByRole('button', { name: 'Data analyst' }).click()
  await page.getByRole('button', { name: 'Start interview' }).click()
  await expect(page.getByText('Question 1 of 5')).toBeVisible()
})

test('a third guest interview asks the visitor to sign in', async ({ page }) => {
  await start(page)
  await start(page)
  await page.goto('/interview/new')
  await page.getByRole('button', { name: 'Product manager' }).click()
  await page.getByRole('button', { name: 'Start interview' }).click()
  await expect(page.getByRole('link', { name: 'Sign in to keep practicing' })).toBeVisible()
})

test('a visitor who lost their session is told, and keeps their answer', async ({ page, context }) => {
  await start(page)
  await page.getByLabel('Your answer').fill('Do not lose this.')
  await context.clearCookies()
  await page.getByRole('button', { name: 'Submit answer' }).click()
  await expect(page.getByText('no longer signed in to this interview')).toBeVisible()
  await expect(page.getByLabel('Your answer')).toHaveValue('Do not lose this.')
})

test('the interview works with the keyboard alone', async ({ page }) => {
  await start(page)
  await page.getByLabel('Your answer').focus()
  await page.keyboard.type('Typed without a mouse.')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Add a number that shows the result.')).toBeVisible()
})

test('the privacy page is linked from the home page', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Privacy' }).click()
  await expect(page).toHaveURL('/privacy')
  await expect(page.getByRole('heading', { name: 'Deleting your data' })).toBeVisible()
})

test('visitors who prefer no motion get a picture of the room', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-room=picture] img')).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
})

test('the room appears for everyone else, moving or as a picture', async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: 'no-preference' })).newPage()
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await expect(page.locator('[data-room=live], [data-room=picture]')).toBeVisible({ timeout: 30_000 })
  await page.getByRole('link', { name: 'See an example report' }).click()
  await expect(page.getByRole('heading', { name: 'Report for Frontend Engineer' })).toBeVisible()
  await page.goBack() // The room was put away while hidden, and has to come back.
  await expect(page.locator('[data-room=live], [data-room=picture]').first()).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('heading', { name: 'Sit down before it counts' })).toBeVisible()
  expect(errors).toEqual([])
})

test('the job description label belongs to the form on screen', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Practice', exact: true }).click()
  await expect(page).toHaveURL('/interview/new')
  await page.getByText('Job description', { exact: true }).filter({ visible: true }).click()
  await expect(page.getByRole('textbox', { name: 'Job description' })).toBeFocused()
})
