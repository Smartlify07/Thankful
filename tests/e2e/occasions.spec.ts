import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const stamp = () => Math.random().toString(36).slice(2, 8)

function trackErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

/** `YYYY-MM-DDTHH:mm` in the browser's local time, for a datetime-local input. */
function toDateTimeLocal(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  )
}

/** Writes a note and picks an occasion box from the sticker tray. */
async function writeOccasionNote(page: Page, kit: string): Promise<string> {
  const name = `${kit} fan ${stamp()}`
  await page.goto('/')
  await page.getByLabel('Recipient name').fill(name)
  await page
    .getByLabel('Your note')
    .fill('Thank you for standing by me all year.')
  await page.getByRole('button', { name: new RegExp(`^${kit} box`) }).click()
  await expect(page.getByText(new RegExp(`${kit} box\\.`))).toBeVisible()
  return name
}

test('an occasion box seals for free and opens as a birthday box', async ({
  page,
  browser,
}) => {
  const errors = trackErrors(page)
  const name = await writeOccasionNote(page, 'Birthday')

  const seal = page.getByRole('button', { name: 'Seal & send' })
  await expect(seal).toBeEnabled()
  await seal.click()

  // No checkout step: the note seals straight into the share dialog.
  const dialog = page.getByRole('dialog', { name: `Sealed for ${name}` })
  await expect(dialog).toBeVisible({ timeout: 20_000 })
  await expect(
    dialog.getByText(/birthday box packed with stickers/),
  ).toBeVisible()
  const url = await dialog.getByLabel('Gift link').inputValue()
  await dialog.getByRole('button', { name: 'Done' }).click()

  const recipientContext = await browser.newContext()
  const recipient = await recipientContext.newPage()
  await recipient.goto(url)
  const frame = recipient.frameLocator('iframe')
  await expect(frame.locator('#gift')).toHaveAttribute(
    'data-occasion',
    'birthday',
  )
  await frame
    .locator('#gift-box')
    .evaluate((element) => (element as HTMLElement).click())
  await expect(frame.locator('#gift-sheet')).toBeVisible({ timeout: 5_000 })
  await expect(frame.locator('#gift-sheet')).toContainText('standing by me')
  await recipientContext.close()

  // The shelf names the kit. Clean up the server row.
  await page.reload()
  const card = page.locator('article', { hasText: `To ${name}` }).first()
  await expect(card.getByText('Birthday box')).toBeVisible({ timeout: 10_000 })
  await card.getByRole('button', { name: 'Toss' }).click()
  await page.getByRole('button', { name: 'Dismiss and delete now' }).click()
  await page.waitForTimeout(800)
  expect(errors).toEqual([])
})

test('a locked occasion box stays shut until its time', async ({
  page,
  browser,
}) => {
  const errors = trackErrors(page)
  const name = await writeOccasionNote(page, 'Graduation')

  await page.getByRole('button', { name: 'Opens right away' }).click()
  await page
    .getByLabel('Opens on')
    .fill(toDateTimeLocal(new Date(Date.now() + 26 * 60 * 60 * 1000)))
  await page.getByRole('button', { name: 'Set' }).click()
  await expect(page.getByRole('button', { name: /^Opens .+·/ })).toBeVisible()

  await page.getByRole('button', { name: 'Seal & send' }).click()

  const dialog = page.getByRole('dialog', { name: `Sealed for ${name}` })
  await expect(dialog).toBeVisible({ timeout: 20_000 })
  await expect(dialog.getByText(/stays shut until/)).toBeVisible()
  const url = await dialog.getByLabel('Gift link').inputValue()
  await dialog.getByRole('button', { name: 'Done' }).click()

  // The recipient sees a countdown, and tapping does nothing yet.
  const recipientContext = await browser.newContext()
  const recipient = await recipientContext.newPage()
  await recipient.goto(url)
  const frame = recipient.frameLocator('iframe')
  await expect(frame.locator('#gift')).toHaveAttribute('data-locked', 'true')
  await expect(frame.locator('#gift-lock-eta')).toHaveText(/^Opens in/)
  await frame
    .locator('#gift-box')
    .evaluate((element) => (element as HTMLElement).click())
  await recipient.waitForTimeout(800)
  await expect(frame.locator('#gift-sheet')).toBeHidden()
  await recipientContext.close()

  // A locked note is not "Opened" on the shelf.
  await page.reload()
  const card = page.locator('article', { hasText: `To ${name}` }).first()
  await expect(card.getByText('Locked')).toBeVisible({ timeout: 10_000 })
  await card.getByRole('button', { name: 'Toss' }).click()
  await page.getByRole('button', { name: 'Dismiss and delete now' }).click()
  await page.waitForTimeout(800)
  expect(errors).toEqual([])
})
