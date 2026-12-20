import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const tag = () => Math.random().toString(36).slice(2, 8)

test('the online gift offers to send your own; the offline file does not', async ({
  page,
  browser,
}) => {
  const errors: Array<string> = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  const name = `Prompt pal ${tag()}`
  await page.goto('/')
  await page.getByLabel('Recipient name').fill(name)
  await page
    .getByLabel('Your note')
    .fill('Thank you for the soup on the greyest Tuesday.')

  await page.getByRole('button', { name: 'Seal & send', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: `Sealed for ${name}` })
  await expect(dialog).toBeVisible({ timeout: 20_000 })
  const url = await dialog.getByLabel('Gift link').inputValue()

  // The kept offline file must not carry a dead link.
  const downloadPromise = page.waitForEvent('download')
  await dialog.getByRole('button', { name: /Download gift file/ }).click()
  const html = await readFile(await (await downloadPromise).path(), 'utf-8')
  expect(html).not.toContain('id="gift-own"')
  expect(html).not.toContain('Send your own thank-you')
  await dialog.getByRole('button', { name: 'Done' }).click()

  // The online gift's postscript sends the reader to the desk.
  const recipientContext = await browser.newContext()
  const recipient = await recipientContext.newPage()
  await recipient.goto(url)
  const frame = recipient.frameLocator('iframe')
  await frame
    .locator('#gift-box')
    .evaluate((element) => (element as HTMLElement).click())
  await expect(frame.locator('#gift-sheet')).toBeVisible({ timeout: 5_000 })
  await frame.getByRole('button', { name: /Send your own thank-you/ }).click()
  await expect(recipient.getByText('A fresh sheet')).toBeVisible({
    timeout: 10_000,
  })
  await recipientContext.close()

  await page.reload()
  const card = page.locator('article', { hasText: `To ${name}` }).first()
  await expect(card).toBeVisible({ timeout: 10_000 })
  await card.getByRole('button', { name: 'Toss' }).click()
  await page.getByRole('button', { name: 'Dismiss and delete now' }).click()
  await page.waitForTimeout(800)
  expect(errors).toEqual([])
})
