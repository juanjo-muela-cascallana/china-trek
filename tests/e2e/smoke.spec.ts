import { expect, test } from '@playwright/test'

test('login page and offline survival kit load', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: /China Trek/ })).toBeVisible()
  await expect(page.getByText(/days to Beijing/)).toBeVisible()
  await page.getByText('Survival kit – no login needed').click()
  await expect(page.getByText('Essentials')).toBeVisible()
  await expect(page.getByText('多少钱?').first()).toBeVisible()
  await page.getByRole('tab', { name: 'Menu' }).click()
  await page.getByLabel('Search the menu decoder').fill('beef')
  await expect(page.getByText('牛肉').first()).toBeVisible()
})
