import { readFile } from 'node:fs/promises'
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

async function writeNote(page: Page, name: string): Promise<void> {
  await page.goto('/')
  await page.getByLabel('Recipient name').fill(name)
  await page
    .getByLabel('Your note')
    .fill('Thank you for the soup on the greyest Tuesday.')
}

async function makePng(page: Page, color: string): Promise<Buffer> {
  const dataUrl = await page.evaluate((fill) => {
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 200
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''
    ctx.fillStyle = fill
    ctx.fillRect(0, 0, 320, 200)
    ctx.fillStyle = '#FFD34E'
    ctx.fillRect(24, 24, 120, 80)
    ctx.fillStyle = '#FF5A4A'
    ctx.fillRect(180, 96, 100, 70)
    return canvas.toDataURL('image/png')
  }, color)
  return Buffer.from(dataUrl.split(',')[1] ?? '', 'base64')
}

async function cleanUpNote(page: Page, name: string): Promise<void> {
  await page.reload()
  const card = page.locator('article', { hasText: `To ${name}` }).first()
  await expect(card).toBeVisible({ timeout: 10_000 })
  await card.getByRole('button', { name: 'Toss' }).click()
  await page.getByRole('button', { name: 'Dismiss and delete now' }).click()
  await page.waitForTimeout(800)
}

test('free ink stamps: three max, tap to remove, and the recipient sees them', async ({
  page,
  browser,
}) => {
  const errors = trackErrors(page)
  const name = `Ink fan ${stamp()}`
  await writeNote(page, name)

  // Open the rail picker and stamp directly on the paper.
  await page.getByRole('button', { name: 'Insert stamp' }).click()
  await page.getByRole('button', { name: 'Heart ink stamp' }).click()
  await expect(
    page.getByRole('button', {
      name: /Heart stamp — drag to move, tap to remove/,
    }),
  ).toBeVisible()
  await expect(page.getByText(/Ink stamps · free, 1\/3 used/)).toBeVisible()

  await page.getByRole('button', { name: 'Star ink stamp' }).click()
  await page.getByRole('button', { name: 'Flower ink stamp' }).click()

  const seal = page.getByRole('button', { name: 'Seal & send', exact: true })
  await expect(seal).toBeEnabled()
  await expect(
    page.getByRole('button', { name: 'Heart ink stamp' }),
  ).toBeDisabled()
  await expect(
    page.getByRole('button', { name: 'Bolt ink stamp' }),
  ).toBeDisabled()

  // Tapping a placed stamp removes it and frees the slot again.
  await page.keyboard.press('Escape')
  await page
    .getByRole('button', { name: /Star stamp — drag to move, tap to remove/ })
    .click()
  await page.getByRole('button', { name: 'Insert stamp' }).click()
  await expect(page.getByText(/Ink stamps · free, 2\/3 used/)).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Bolt ink stamp' }),
  ).toBeEnabled()
  await page.keyboard.press('Escape')

  await seal.click()
  const dialog = page.getByRole('dialog', { name: `Sealed for ${name}` })
  await expect(dialog).toBeVisible({ timeout: 20_000 })
  const url = await dialog.getByLabel('Gift link').inputValue()

  const downloadPromise = page.waitForEvent('download')
  await dialog.getByRole('button', { name: /Download gift file/ }).click()
  const download = await downloadPromise
  const filePath = await download.path()
  const html = await readFile(filePath, 'utf-8')
  expect(html.match(/class="sheet-stamp paper-stamp"/g)).toHaveLength(2)
  expect(html).not.toContain('class="sheet-photo')
  await dialog.getByRole('button', { name: 'Done' }).click()

  const recipientContext = await browser.newContext()
  const recipient = await recipientContext.newPage()
  await recipient.goto(url)
  const frame = recipient.frameLocator('iframe')
  await frame
    .locator('#gift-box')
    .evaluate((element) => (element as HTMLElement).click())
  await expect(frame.locator('#gift-sheet')).toBeVisible({ timeout: 5_000 })
  await expect(frame.locator('#gift-sheet')).toContainText('greyest Tuesday')
  await expect(frame.locator('.sheet-stamp')).toHaveCount(2)
  await recipientContext.close()

  await cleanUpNote(page, name)
  expect(errors).toEqual([])
})

test('two-finger pinch resizes a placed photo proportionally', async ({
  page,
}) => {
  const errors = trackErrors(page)
  const name = `Pinch fan ${stamp()}`
  await writeNote(page, name)
  await page.getByRole('button', { name: 'Insert photo' }).click()
  await page.locator('input[type=file]').setInputFiles({
    name: 'snapshot.png',
    mimeType: 'image/png',
    buffer: await makePng(page, '#74E0B5'),
  })
  const photo = page.getByRole('group', { name: /^Photo 1/ })
  await expect(photo).toBeVisible({ timeout: 10_000 })
  const before = await photo.boundingBox()
  expect(before).toBeTruthy()
  const box = before!

  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  await photo.evaluate(
    (element, center) => {
      const fire = (
        target: EventTarget,
        type: string,
        pointerId: number,
        x: number,
        y: number,
      ) => {
        target.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId,
            pointerType: 'touch',
            isPrimary: pointerId === 1,
            clientX: x,
            clientY: y,
          }),
        )
      }
      const { cx: x, cy: y } = center
      fire(element, 'pointerdown', 1, x - 24, y)
      fire(element, 'pointerdown', 2, x + 24, y)
      fire(window, 'pointermove', 1, x - 48, y)
      fire(window, 'pointermove', 2, x + 48, y)
      fire(window, 'pointerup', 1, x - 48, y)
      fire(window, 'pointerup', 2, x + 48, y)
    },
    { cx, cy },
  )

  await expect
    .poll(async () => (await photo.boundingBox())?.width ?? 0)
    .toBeGreaterThan(box.width * 1.4)
  expect(errors).toEqual([])
})

test('pictures and paid stamps share one ₦1,200 payment and lift aside to read', async ({
  page,
  browser,
}) => {
  const errors = trackErrors(page)
  const name = `Collage fan ${stamp()}`
  await writeNote(page, name)

  // Paid wax stamp: ₦200 on its own.
  await page.getByRole('button', { name: 'Insert stamp' }).click()
  await page.getByRole('button', { name: 'Heart wax seal, paid stamp' }).click()
  await expect(
    page.getByRole('button', { name: /Heart wax seal stamp — drag/ }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Seal & send · ₦200' }),
  ).toBeVisible()

  // Remove it: the price goes back to free.
  await page.keyboard.press('Escape')
  await page
    .getByRole('button', { name: /Heart wax seal stamp — drag/ })
    .click()
  await expect(
    page.getByRole('button', { name: 'Seal & send', exact: true }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Insert stamp' }).click()
  await page.getByRole('button', { name: 'Heart wax seal, paid stamp' }).click()
  await page.keyboard.press('Escape')

  // Two photos, then bring the first one in front and remove the second.
  await page.getByRole('button', { name: 'Insert photo' }).click()
  const fileInput = page.locator('input[type=file]')
  await fileInput.setInputFiles({
    name: 'snapshot.png',
    mimeType: 'image/png',
    buffer: await makePng(page, '#2F55E8'),
  })
  await expect(page.getByRole('group', { name: /^Photo 1/ })).toBeVisible({
    timeout: 10_000,
  })
  await expect(
    page.getByRole('button', { name: 'Seal & send · ₦700' }),
  ).toBeVisible()

  // Drag the photo a little, then resize it with the corner handle.
  const photo = page.getByRole('group', { name: /^Photo 1/ })
  const before = await photo.boundingBox()
  expect(before).toBeTruthy()
  if (before) {
    await page.mouse.move(
      before.x + before.width / 2,
      before.y + before.height / 2,
    )
    await page.mouse.down()
    await page.mouse.move(
      before.x + before.width / 2 + 36,
      before.y + before.height / 2 + 24,
      { steps: 4 },
    )
    await page.mouse.up()
    const moved = await photo.boundingBox()
    expect(moved?.x).toBeGreaterThan(before.x + 10)

    const resize = page.getByRole('button', { name: 'Resize photo 1' })
    const handle = await resize.boundingBox()
    expect(handle).toBeTruthy()
    if (handle) {
      await page.mouse.move(
        handle.x + handle.width / 2,
        handle.y + handle.height / 2,
      )
      await page.mouse.down()
      await page.mouse.move(
        handle.x + handle.width / 2 + 40,
        handle.y + handle.height / 2 + 40,
        { steps: 4 },
      )
      await page.mouse.up()
      const resized = await photo.boundingBox()
      expect(resized?.width).toBeGreaterThan(before.width + 5)
    }
  }

  await page.getByRole('button', { name: 'Insert photo' }).click()
  await fileInput.setInputFiles({
    name: 'second.png',
    mimeType: 'image/png',
    buffer: await makePng(page, '#74E0B5'),
  })
  await expect(page.getByRole('group', { name: /^Photo 2/ })).toBeVisible({
    timeout: 10_000,
  })
  await page.getByRole('group', { name: /^Photo 1/ }).focus()
  await page.getByRole('button', { name: 'Bring photo forward' }).click()
  await expect(
    page.getByRole('group', { name: /^Photo 2, selected/ }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Remove photo' }).click()
  await expect(page.getByRole('group', { name: /^Photo 1/ })).toHaveCount(1)

  // Birthday box ₦500 + paid stamp ₦200 + photos ₦500 = one ₦1,200 payment.
  await page.getByRole('button', { name: /^Birthday box/ }).click()
  const seal = page.getByRole('button', { name: 'Seal & send · ₦1,200' })
  await expect(seal).toBeEnabled()
  await seal.click()

  const sheet = page.getByRole('dialog', {
    name: 'Pay ₦1,200 to seal this note',
  })
  await expect(
    sheet.getByRole('list', { name: 'What you are paying for' }),
  ).toContainText('Birthday box')
  await expect(
    sheet.getByRole('list', { name: 'What you are paying for' }),
  ).toContainText('Wax & foil stamps')
  await expect(
    sheet.getByRole('list', { name: 'What you are paying for' }),
  ).toContainText('Photos (1)')
  await sheet
    .getByLabel('Email for your receipt')
    .fill(`collage-${stamp()}@example.com`)
  await sheet.getByRole('button', { name: 'Continue to payment' }).click()

  const dialog = page.getByRole('dialog', { name: `Sealed for ${name}` })
  await expect(dialog).toBeVisible({ timeout: 20_000 })
  const url = await dialog.getByLabel('Gift link').inputValue()

  const downloadPromise = page.waitForEvent('download')
  await dialog.getByRole('button', { name: /Download gift file/ }).click()
  const download = await downloadPromise
  const html = await readFile(await download.path(), 'utf-8')
  expect(html).toContain('data-occasion="birthday"')
  expect(html).toContain('data-luxe="true"')
  expect(html.match(/class="sheet-photo paper-photo"/g)).toHaveLength(1)
  expect(html).toContain('data:image/jpeg;base64,')
  await dialog.getByRole('button', { name: 'Done' }).click()

  // Recipient: same sheet, photo lifts aside on tap and taps back.
  const recipientContext = await browser.newContext()
  const recipient = await recipientContext.newPage()
  await recipient.goto(url)
  const frame = recipient.frameLocator('iframe')
  await frame
    .locator('#gift-box')
    .evaluate((element) => (element as HTMLElement).click())
  await expect(frame.locator('#gift-sheet')).toBeVisible({ timeout: 5_000 })
  await expect(frame.locator('.sheet-stamp[data-luxe="true"]')).toHaveCount(1)
  const placedPhoto = frame.locator('.sheet-photo')
  await expect(placedPhoto).toHaveCount(1)
  await expect(placedPhoto).toHaveAttribute('aria-pressed', 'false')
  await placedPhoto.click()
  await expect(placedPhoto).toHaveAttribute('data-lifted', 'true')
  await expect(placedPhoto).toHaveAttribute('aria-pressed', 'true')
  await placedPhoto.click()
  await expect(placedPhoto).not.toHaveAttribute('data-lifted', 'true')
  await recipientContext.close()

  // Sharing from the shelf later still downloads a file with the photos inside.
  await page.reload()
  const card = page.locator('article', { hasText: `To ${name}` }).first()
  await expect(card.getByText('Birthday box')).toBeVisible({ timeout: 10_000 })
  await card.getByRole('button', { name: 'Share' }).click()
  const shelfDialog = page.getByRole('dialog', { name: `Sealed for ${name}` })
  const shelfDownload = page.waitForEvent('download')
  await shelfDialog.getByRole('button', { name: /Download gift file/ }).click()
  const shelfFile = await (await shelfDownload).path()
  const shelfHtml = await readFile(shelfFile, 'utf-8')
  expect(shelfHtml).toContain('class="sheet-photo paper-photo"')
  expect(shelfHtml).toContain('data:image/jpeg;base64,')
  await shelfDialog.getByRole('button', { name: 'Done' }).click()

  await cleanUpNote(page, name)
  expect(errors).toEqual([])
})
