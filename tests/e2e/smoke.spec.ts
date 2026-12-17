import { expect, test } from '@playwright/test'

test('the app shell loads', async ({ page }) => {
  const errors: Array<string> = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', (err) => errors.push(err.message))

  await page.goto('/')
  await expect(page).toHaveTitle('Thankful — write a thank-you on paper')
  await expect(page.getByRole('heading', { name: 'Thankful' })).toBeVisible()
  expect(errors).toEqual([])
})
