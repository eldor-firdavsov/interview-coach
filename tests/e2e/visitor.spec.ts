import { expect } from '@playwright/test'
import { answerAll, start, test, tipFor } from './helpers'

test('the form works again after practice was busy', async ({ page }) => {
  await page.route('**/api/interviews', route => route.fulfill({ status: 503, json: { error: 'busy' } }), { times: 1 })
  await page.goto('/interview/new')
  await page.getByRole('button', { name: 'Data analyst' }).click()
  await page.getByRole('button', { name: 'Start interview' }).click()
  const notice = page.getByRole('dialog', { name: 'The interviewer is busy' })
  await expect(notice.getByRole('link', { name: 'See an example report' })).toBeVisible()
  await notice.getByRole('button', { name: 'Try again' }).click() // The text is still there, so this is enough.
  await expect(page.getByText('Question 1 of 5')).toBeVisible()
})

test('a guest can keep starting interviews', async ({ page }) => {
  for (let i = 0; i < 4; i++) await start(page)
})

test('losing the internet is announced, and so is getting it back', async ({ page, context }) => {
  await start(page)
  await context.setOffline(true)
  await expect(page.getByText('No internet. Your text stays here.')).toBeVisible()
  await page.getByLabel('Your answer').fill('Written on a train.')
  await page.getByRole('button', { name: 'Submit answer' }).click()
  const notice = page.getByRole('dialog', { name: "Your answer wasn't sent" })
  await expect(notice).toBeVisible()
  await context.setOffline(false)
  await expect(page.getByText("You're back online.")).toBeVisible()
  await notice.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText(tipFor(1))).toBeVisible()
})

test('a visitor who lost their session is told, and keeps their answer', async ({ page, context }) => {
  await start(page)
  await page.getByLabel('Your answer').fill('Do not lose this.')
  await context.clearCookies()
  await page.getByRole('button', { name: 'Submit answer' }).click()
  const notice = page.getByRole('dialog', { name: "You're no longer signed in" })
  await expect(notice.getByRole('link', { name: 'Sign in' })).toBeVisible()
  await notice.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByLabel('Your answer')).toHaveValue('Do not lose this.')
})

test('the interview works with the keyboard alone', async ({ page }) => {
  await start(page)
  await page.getByLabel('Your answer').focus()
  await page.keyboard.type('Typed without a mouse.')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByText(tipFor(1))).toBeVisible()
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

test('the closing words of the home page lead back to the form', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Start interview' })).toBeInViewport()
  await page.getByRole('link', { name: 'Start interview' }).click()
  await expect(page.getByRole('heading', { name: 'What job are you interviewing for?' })).toBeInViewport()
})

test('a guest can sign in from the bar at the top', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation').getByRole('link', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in to keep your interviews' })).toBeVisible()
})

test('a finished report offers a link to the site, not to the report', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }))
  await start(page)
  await answerAll(page)
  await page.getByRole('button', { name: 'Share Markup' }).click()
  await expect(page.getByRole('button', { name: 'Link Copied' })).toBeVisible()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toMatch(/https:\/\/interview-coach-chi-one\.vercel\.app\/en$/)
})

test('search engines find the public pages and skip the private ones', async ({ page, request }) => {
  expect(await (await request.get('/robots.txt')).text()).toContain('/sitemap.xml')
  expect(await (await request.get('/sitemap.xml')).text()).toContain('/uz/example')
  await page.goto('/uz/example')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /^https:.*\/uz\/example$/)
  await expect(page.locator('link[hreflang="ru"]')).toHaveAttribute('href', /^https:.*\/ru\/example$/)
  const picture = await page.locator('meta[property="og:image"]').getAttribute('content')
  expect((await request.get(new URL(picture!).pathname)).status()).toBe(200)
  await page.goto('/sign-in')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
})
