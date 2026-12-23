import { expect, type Page } from '@playwright/test'
import { ownAddress, start, test } from './helpers'

const choose = (page: Page, from: string, to: string) => page.getByRole('combobox', { name: from }).selectOption(to)

test('a visitor whose browser is in Russian gets the whole site in Russian', async ({ browser }) => {
  const page = await (await browser.newContext({ locale: 'ru-RU' })).newPage()
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
  await expect(page.getByRole('heading', { name: 'Репетиция перед важным днём' })).toBeVisible()
  await page.getByRole('link', { name: 'Посмотреть пример отчёта' }).click()
  await expect(page).toHaveURL('/example')
  await expect(page.getByRole('heading', { name: 'Отчёт: Фронтенд-разработчик' })).toBeVisible()
  await page.goto('/dashboard') // Sent to sign in, still in Russian.
  await expect(page.getByRole('heading', { name: 'Войдите, чтобы сохранить собеседования' })).toBeVisible()
  await page.goto('/nothing/here')
  await expect(page.getByRole('heading', { name: 'Такой страницы нет' })).toBeVisible()
})

test('an interview runs in Uzbek after choosing it', async ({ page }) => {
  await page.goto('/interview/new')
  await choose(page, 'Language', 'uz')
  await expect(page.getByRole('heading', { name: 'Qaysi ish uchun suhbatga borasiz?' })).toBeVisible()
  await expect(async () => { // The page has just reloaded, so an early click may come before it is ready.
    await page.getByRole('button', { name: 'Maʼlumotlar tahlilchisi' }).click()
    await expect(page.getByRole('textbox')).not.toHaveValue('', { timeout: 500 })
  }).toPass()
  await page.getByRole('button', { name: 'Suhbatni boshlash' }).click()
  await expect(page.getByText('5 ta savoldan 1-savol')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Hamkasbingiz bilan kelisha olmagan holatni aytib bering.' })).toBeVisible()
  await page.getByLabel('Javobingiz').fill('Mening javobim.')
  await page.getByRole('button', { name: 'Javobni yuborish' }).click()
  await expect(page.getByRole('button', { name: 'Keyingi savol' })).toBeVisible()
})

test('changing the language keeps a half-written answer and the choice', async ({ page }) => {
  await start(page)
  const address = page.url()
  await page.getByLabel('Your answer').fill('Half an ans')
  await choose(page, 'Language', 'ru')
  await expect(page.getByLabel('Ваш ответ')).toHaveValue('Half an ans')
  expect(page.url()).toBe(address)
  await page.goto('/privacy')
  await expect(page.getByRole('heading', { name: 'Как удалить свои данные' })).toBeVisible()
  await choose(page, 'Язык', 'en')
  await expect(page.getByRole('heading', { name: 'Deleting your data' })).toBeVisible()
})

test('a link can open the site in a language, and the choice can still be changed', async ({ page }) => {
  await ownAddress(page)
  await page.goto('/uz/example')
  await expect(page.getByRole('heading', { name: 'Hisobot: Frontend dasturchi' })).toBeVisible()
  await page.getByRole('link', { name: 'Mashq', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Qaysi ish uchun suhbatga borasiz?' })).toBeVisible()
  await page.goto('/uz/example')
  await choose(page, 'Til', 'en')
  await expect(page).toHaveURL('/example')
  await expect(page.getByRole('heading', { name: 'Report for Frontend Engineer' })).toBeVisible()
})

test('the interviewer greets the visitor and leads into the next question', async ({ page }) => {
  await start(page)
  await expect(page.getByRole('heading', { name: 'Hi, thanks for coming in.' })).toBeVisible()
  await page.getByLabel('Your answer').fill('I moved a deadline.')
  await page.getByRole('button', { name: 'Submit answer' }).click()
  await page.getByRole('button', { name: 'Next question' }).click()
  await expect(page.getByRole('heading', { name: "Let's stay with your experience for a moment." })).toBeVisible()
})

test('the footer links to every language, so search engines can follow them', async ({ page }) => {
  await page.goto('/')
  const footer = page.getByRole('contentinfo')
  for (const [name, address] of [['English', '/en'], ['Русский', '/ru'], ['Oʻzbekcha', '/uz']]) {
    await expect(footer.getByRole('link', { name })).toHaveAttribute('href', address)
  }
  await footer.getByRole('link', { name: 'Oʻzbekcha' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'uz')
})
