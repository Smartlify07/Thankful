import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const stamp = () => Math.random().toString(36).slice(2, 8)

test('write on paper, seal & send, recipient opens the gift, shelf shows opened', async ({
  page,
  browser,
}) => {
  const errors: Array<string> = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  const name = `Ada ${stamp()}`
  const body =
    'Thank you for the soup on the greyest Tuesday. You made the week lighter.'

  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Thankful' })).toBeVisible()
  await page.getByLabel('Recipient name').fill(name)
  await page.getByLabel('Your note').fill(body)
  await page.getByLabel('Your name').fill('Obinna')
  await expect(page.getByText('Saved on this device')).toBeVisible({
    timeout: 10_000,
  })

  await page.getByRole('button', { name: 'Seal & send' }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByText(`Sealed for ${name}`)).toBeVisible()
  const url = await dialog.getByLabel('Gift link').inputValue()
  expect(url).toMatch(/\/g\/[A-Za-z0-9_-]{16,}/)

  // Download the offline gift file and check it is real HTML.
  const downloadPromise = page.waitForEvent('download')
  await dialog.getByRole('button', { name: /Download gift file/ }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^thankful-for-.*\.html$/)
  const filePath = await download.path()
  expect(filePath).toBeTruthy()
  const fileHtml = await readFile(filePath, 'utf-8')
  expect(fileHtml).toContain('<!doctype html>')
  expect(fileHtml).toContain(name)

  await dialog.getByRole('button', { name: 'Done' }).click()
  await expect(dialog).toBeHidden()

  // Recipient opens the share link: box scene in iframe, tap it, read the sheet.
  const recipientContext = await browser.newContext()
  const recipient = await recipientContext.newPage()
  const recipientErrors: Array<string> = []
  recipient.on('pageerror', (error) => recipientErrors.push(error.message))
  await recipient.goto(url)
  await expect(recipient).toHaveTitle(
    new RegExp(`A thank-you for ${name.slice(0, 4)}`),
  )
  const frame = recipient.frameLocator('iframe')
  const box = frame.locator('#gift-box')
  await expect(box).toBeVisible()
  // The closed box bobs continuously, so trigger the button's click directly.
  await box.evaluate((element) => (element as HTMLElement).click())
  await expect(frame.locator('#gift-sheet')).toBeVisible({ timeout: 5_000 })
  await expect(frame.locator('#gift-sheet')).toContainText(body)
  expect(recipientErrors).toEqual([])
  await recipientContext.close()

  // Sender's shelf shows the note as Opened after a refresh.
  await page.reload()
  const card = page.locator('article', { hasText: `To ${name}` }).first()
  await expect(card).toBeVisible({ timeout: 10_000 })
  await expect(card.getByText('Opened')).toBeVisible({ timeout: 10_000 })
  expect(errors).toEqual([])

  // Clean up the server row so the shelf stays tidy.
  await card.getByRole('button', { name: 'Toss' }).click()
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: 'Undo' })).toBeHidden()
  await card.getByRole('button', { name: 'Toss' }).click()
  await page.getByRole('button', { name: 'Dismiss and delete now' }).click()
  await page.waitForTimeout(800)
})

test('tossing the sheet crumples it, clears the paper and Undo restores it', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByLabel('Recipient name').fill(`Grace ${stamp()}`)
  await page
    .getByLabel('Your note')
    .fill('A small note that will be un-tossed.')
  await expect(page.getByText('Saved on this device')).toBeVisible({
    timeout: 10_000,
  })

  await page.getByRole('button', { name: 'Toss sheet' }).click()
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible()
  // Crumple finishes and the composer resets to a blank sheet.
  await expect(page.getByLabel('Your note')).toHaveValue('', { timeout: 5_000 })
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByLabel('Your note')).toHaveValue(
    'A small note that will be un-tossed.',
  )
  await expect(page.getByLabel('Recipient name')).toHaveValue(/^Grace /)
})

test('sealed notes cannot share without a recipient and the shelf labels state', async ({
  page,
}) => {
  await page.goto('/')
  const seal = page.getByRole('button', { name: 'Seal & send' })
  await expect(seal).toBeDisabled()
  await page.getByLabel('Your note').fill('Just a body, no name yet.')
  await expect(seal).toBeDisabled()
  await expect(page.getByText('Nothing here yet.')).toBeVisible()
})

test('reload paints the note from the local snapshot even without IndexedDB', async ({
  page,
}) => {
  const name = `Snapshot ${stamp()}`
  const body = 'This sheet should be on screen from the first paint.'
  await page.goto('/')
  await page.getByLabel('Recipient name').fill(name)
  await page.getByLabel('Your note').fill(body)
  await page.getByLabel('Your name').fill('Obinna')
  await expect(page.getByText('Saved on this device')).toBeVisible({
    timeout: 10_000,
  })

  // Returning from Paystack reloads the page; IndexedDB may still be opening.
  await page.addInitScript(() => {
    try {
      Object.defineProperty(window, 'indexedDB', {
        configurable: true,
        get: () => undefined,
      })
    } catch {
      // Ignore: the snapshot path is still exercised when the property exists.
    }
  })
  await page.reload()
  await expect(page.getByLabel('Recipient name')).toHaveValue(name)
  await expect(page.getByLabel('Your note')).toHaveValue(body)
  await expect(page.getByLabel('Your name')).toHaveValue('Obinna')
})
