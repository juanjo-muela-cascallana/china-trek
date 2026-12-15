import { expect, type Page } from '@playwright/test'

export const PASSWORD = 'e2e-Pass-2027!'

export function e2eEmail(tag: string) {
  return `e2e-${tag}-${Date.now()}-${Math.floor(Math.random() * 1e4)}@china-trek.dev`
}

export async function signUp(page: Page, email: string, name: string, code = process.env.E2E_INVITE!) {
  await page.goto('./')
  await page.getByRole('tab', { name: 'Sign up' }).click()
  await page.getByLabel('Group invite code').fill(code)
  await page.getByLabel('Display name').fill(name)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: /Join the trek/ }).click()
}

export async function logIn(page: Page, email: string) {
  await page.goto('./')
  await page.getByRole('tab', { name: 'Log in' }).click()
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Log in' }).click()
}

/** Play through a whole lesson, answering with the first option. */
export async function playLesson(page: Page) {
  for (let step = 0; step < 60; step++) {
    if (await page.getByTestId('finish').isVisible()) return
    const cont = page.getByTestId('continue-btn')
    if (await cont.isVisible()) {
      await cont.click()
      continue
    }
    const skip = page.getByTestId('skip')
    if (await skip.isVisible()) {
      await skip.click()
      continue
    }
    const tiles = page.getByTestId('tile')
    if ((await tiles.count()) > 0 && (await page.getByTestId('check').isVisible())) {
      const n = await tiles.count()
      for (let i = 0; i < n; i++) await tiles.nth(i).click()
      await page.getByTestId('check').click()
      continue
    }
    const opt = page.getByTestId('option').first()
    if (await opt.isVisible()) {
      await opt.click()
      continue
    }
    await page.waitForTimeout(200)
  }
  await expect(page.getByTestId('finish')).toBeVisible()
}
