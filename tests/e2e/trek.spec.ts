import { expect, test } from '@playwright/test'
import { e2eEmail, logIn, playLesson, signUp } from './helpers'

test('wrong invite code is refused', async ({ page }) => {
  await signUp(page, e2eEmail('bad'), 'Stranger', 'NOT-A-CODE')
  await expect(page.getByRole('alert')).toContainText('invite code is not valid')
})

test('sign up → lesson → reload → other device → leaderboard', async ({ browser }) => {
  const emailA = e2eEmail('a')
  const nameA = `E2E Alice ${Date.now() % 10000}`
  const ctxA = await browser.newContext()
  const a = await ctxA.newPage()
  await signUp(a, emailA, nameA)
  await expect(a.getByTestId('continue')).toBeVisible()
  await expect(a.getByTestId('today-xp')).toHaveText('0')

  // finish one lesson
  await a.getByTestId('continue').click()
  await playLesson(a)
  const xpText = (await a.getByTestId('lesson-xp').textContent())!.replace('+', '')
  const xp = Number(xpText)
  expect(xp).toBeGreaterThan(5)
  await a.getByTestId('finish').click()
  await expect(a.getByTestId('today-xp')).toHaveText(String(xp))
  await expect(a.getByTestId('streak')).toHaveText('1')

  // reload: progress is still there
  await a.reload()
  await expect(a.getByTestId('today-xp')).toHaveText(String(xp))
  await expect(a.getByText(/[1-9]\d* of \d+ words & phrases learned/)).toBeVisible()

  // wait for the cloud sync, then open a fresh "device"
  await a.getByRole('navigation').getByRole('button', { name: /Me$/ }).click()
  await expect(a.getByText('all saved to the cloud')).toBeVisible({ timeout: 20_000 })
  const learned = await a.getByTestId('stat-learned').textContent()
  const ctxA2 = await browser.newContext()
  const a2 = await ctxA2.newPage()
  await logIn(a2, emailA)
  await expect(a2.getByTestId('today-xp')).toHaveText(String(xp))
  await a2.getByRole('navigation').getByRole('button', { name: /Me$/ }).click()
  await expect(a2.getByTestId('stat-learned')).toHaveText(learned!)

  // second user sees the first on the leaderboard
  const ctxB = await browser.newContext()
  const b = await ctxB.newPage()
  await signUp(b, e2eEmail('b'), 'E2E Bob')
  await expect(b.getByTestId('continue')).toBeVisible()
  await b.getByRole('navigation').getByRole('button', { name: /Friends/ }).click()
  const board = b.getByTestId('leaderboard')
  await expect(board).toContainText(nameA)
  await expect(board).toContainText(`${xp} XP`)

  await Promise.all([ctxA.close(), ctxA2.close(), ctxB.close()])
})

test('review queue and survival kit work after a lesson', async ({ page }) => {
  await signUp(page, e2eEmail('c'), 'E2E Carol')
  await page.getByTestId('continue').click()
  await playLesson(page)
  await page.getByTestId('finish').click()
  await page.getByRole('navigation').getByRole('button', { name: /Kit/ }).click()
  await expect(page.getByText('Survival kit')).toBeVisible()
  await page.getByRole('tab', { name: 'Show' }).click()
  await page.getByText('Driver, please take me to this address:').click()
  await page.getByLabel('Hotel address').fill('上海市黄浦区南京东路1号')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('上海市黄浦区南京东路1号')).toBeVisible()
})
