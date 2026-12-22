import { expect } from '@playwright/test'
import { answerAll, start, test, tipFor } from './helpers'

test('a guest goes from job description to saved report', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Frontend engineer' }).click()
  await page.getByRole('button', { name: 'Start interview' }).click()

  for (let n = 1; n <= 5; n++) {
    await expect(page.getByText(`Question ${n} of 5`)).toBeVisible()
    if (n === 3) { // Leaving partway and coming back resumes at the same question.
      await page.reload()
      await expect(page.getByText('Question 3 of 5')).toBeVisible()
    }
    await page.getByLabel('Your answer').fill(`This is my answer to question ${n}.`)
    await page.getByRole('button', { name: 'Submit answer' }).click()
    await expect(page.getByText(tipFor(n))).toBeVisible()
    if (n < 5) await page.getByRole('button', { name: 'Next question' }).click()
  }

  await page.getByRole('link', { name: 'See your report' }).click()
  const complete = async () => {
    for (const name of ['What worked', 'What held you back', 'A stronger answer to question 1', 'Practice next', 'Your answers']) {
      await expect(page.getByRole('heading', { name })).toBeVisible()
    }
    await expect(page.getByText('Clear answers that need more evidence.')).toBeVisible()
    const last = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Why does this role interest you?' }) })
    await last.getByRole('button', { name: 'Read Your Answer' }).click() // Turns the paper over to what they wrote.
    await expect(page.getByRole('paragraph').filter({ hasText: 'This is my answer to question 5.' })).toBeVisible()
  }
  await complete()
  await expect(page.getByRole('link', { name: 'Sign in to save it' })).toBeVisible()
  await page.reload()
  await complete()
})

test("one guest can't open another guest's interview", async ({ page, browser }) => {
  await page.goto('/interview/new')
  await page.getByRole('button', { name: 'Data analyst' }).click()
  await page.getByRole('button', { name: 'Start interview' }).click()
  await expect(page.getByText('Question 1 of 5')).toBeVisible()

  const stranger = await (await browser.newContext()).newPage()
  await stranger.goto(page.url())
  await expect(stranger.getByRole('heading', { name: "This page isn't here" })).toBeVisible()
})

test('a report that fails says so in a window, and works on the second try', async ({ page }) => {
  await page.route('**/report', route => route.request().method() === 'POST'
    ? route.fulfill({ contentType: 'application/x-ndjson', body: '{"type":"error"}\n' }) : route.continue(), { times: 1 })
  await start(page)
  await answerAll(page, false)
  const notice = page.getByRole('dialog', { name: "Your report isn't ready yet" })
  await expect(notice).toBeVisible()
  await notice.getByRole('button', { name: 'Try again' }).click()
  await expect(notice).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Practice next' })).toBeVisible()
})
