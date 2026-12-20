import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const OUTBOX_DIR = join(process.cwd(), '.mail-outbox')
const stamp = () => Math.random().toString(36).slice(2, 8)

/** The newest magic link emailed to this address (the mock outbox has it). */
async function waitForMagicLink(email: string): Promise<string> {
  const deadline = Date.now() + 20_000
  while (Date.now() < deadline) {
    try {
      const files = (await readdir(OUTBOX_DIR)).sort().reverse()
      for (const file of files) {
        const mail = JSON.parse(
          await readFile(join(OUTBOX_DIR, file), 'utf8'),
        ) as { to?: string; text?: string }
        if (mail.to !== email) continue
        const match = mail.text?.match(
          /https?:\/\/\S+\/auth\/verify\?token=[A-Za-z0-9_%.-]+/,
        )
        if (match) return match[0]
      }
    } catch {
      // The outbox appears with the first email of the run.
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(`No magic link arrived for ${email}`)
}

function trackErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

/** Verifying the link touches the database a few times; never race it. */
async function expectSignedIn(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { name: 'You’re in' })).toBeVisible({
    timeout: 20_000,
  })
}

async function writeNote(page: Page, name: string): Promise<void> {
  await page.goto('/')
  await page.getByLabel('Recipient name').fill(name)
  await page.getByLabel('Your note').fill(`Thank you, ${name}. Truly.`)
  await page.getByRole('button', { name: 'Seal & send', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: `Sealed for ${name}` })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Done' }).click()
  await expect(dialog).toBeHidden()
}

async function requestLink(page: Page, email: string): Promise<void> {
  await page.goto('/')
  await page
    .getByRole('button', { name: 'Sign in to keep your shelf on every device' })
    .click()
  const sheet = page.getByRole('dialog', { name: 'Sign in to Thankful' })
  await sheet.getByLabel('Email').fill(email)
  await sheet.getByRole('button', { name: 'Email me a link' }).click()
  await expect(
    sheet.getByRole('heading', { name: 'Check your inbox' }),
  ).toBeVisible()
}

async function tossNote(page: Page, name: string): Promise<void> {
  const card = page.locator('article', { hasText: `To ${name}` }).first()
  await card.getByRole('button', { name: 'Toss' }).click()
  await page.getByRole('button', { name: 'Dismiss and delete now' }).click()
  await expect(card).toBeHidden({ timeout: 10_000 })
}

test('magic link signs in across two browsers and the shelf follows', async ({
  page,
  browser,
}) => {
  test.setTimeout(180_000)
  const errors = trackErrors(page)
  const email = `sync-${stamp()}@example.com`
  const mine = `Mine ${stamp()}`
  const theirs = `Theirs ${stamp()}`

  // A note exists on this device before signing in.
  await writeNote(page, mine)

  // A fresh device with an empty shelf offers the sign-in door.
  const mailContext = await browser.newContext()
  const mailPage = await mailContext.newPage()
  await mailPage.goto('/')
  await mailPage
    .getByRole('button', { name: 'Already have notes? Sign in' })
    .click()
  await expect(
    mailPage.getByRole('dialog', { name: 'Sign in to Thankful' }),
  ).toBeVisible()
  await mailPage.keyboard.press('Escape')

  await requestLink(page, email)
  const url = await waitForMagicLink(email)

  // The email opens in that other browser: it signs in there.
  await mailPage.goto(url)
  await expectSignedIn(mailPage)

  // The tab that asked finishes on its own.
  const sheet = page.getByRole('dialog', { name: 'Sign in to Thankful' })
  await expect(sheet.getByRole('heading', { name: 'Signed in' })).toBeVisible({
    timeout: 20_000,
  })
  await page.keyboard.press('Escape')

  // A note made in the other browser joins this shelf.
  await writeNote(mailPage, theirs)
  await page.reload()
  await expect(
    page.locator('article', { hasText: `To ${theirs}` }).first(),
  ).toBeVisible({ timeout: 10_000 })

  // Signing out keeps this device's note and hides the synced one.
  await page.getByRole('button', { name: /Signed in as/ }).click()
  await sheet.getByRole('button', { name: 'Sign out' }).click()
  await expect(
    page.locator('article', { hasText: `To ${mine}` }).first(),
  ).toBeVisible()
  await expect(
    page.locator('article', { hasText: `To ${theirs}` }),
  ).toBeHidden()

  // Signing back in brings the synced note back.
  await requestLink(page, email)
  const secondUrl = await waitForMagicLink(email)
  await mailPage.goto(secondUrl)
  await expectSignedIn(mailPage)
  await expect(sheet.getByRole('heading', { name: 'Signed in' })).toBeVisible({
    timeout: 20_000,
  })
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(
    page.locator('article', { hasText: `To ${theirs}` }).first(),
  ).toBeVisible({ timeout: 10_000 })

  // Deleting the account ends the session; notes stay on their devices.
  await page.getByRole('button', { name: /Signed in as/ }).click()
  await sheet.getByRole('button', { name: 'Delete account' }).click()
  await sheet.getByRole('button', { name: 'Delete account' }).click()
  await expect(sheet).toBeHidden()
  await expect(
    page.locator('article', { hasText: `To ${mine}` }).first(),
  ).toBeVisible()
  await expect(
    page.locator('article', { hasText: `To ${theirs}` }),
  ).toBeHidden()

  // Clean up both server rows.
  await tossNote(page, mine)
  await mailPage.goto('/')
  await tossNote(mailPage, theirs)
  await mailContext.close()

  expect(errors).toEqual([])
})

test('a paid note attaches to the account by verified email', async ({
  page,
  browser,
}) => {
  test.setTimeout(180_000)
  const email = `paid-${stamp()}@example.com`
  const name = `Birthday fan ${stamp()}`

  // Another browser buys an occasion box with this email.
  const buyerContext = await browser.newContext()
  const buyer = await buyerContext.newPage()
  await buyer.goto('/')
  await buyer.getByLabel('Recipient name').fill(name)
  await buyer.getByLabel('Your note').fill('Thank you for the whole year.')
  await buyer.getByRole('button', { name: /^Birthday box/ }).click()
  await buyer.getByRole('button', { name: 'Seal & send · ₦500' }).click()
  const paySheet = buyer.getByRole('dialog', {
    name: 'Pay ₦500 to seal this note',
  })
  await paySheet.getByLabel('Email for your receipt').fill(email)
  await paySheet.getByRole('button', { name: 'Continue to payment' }).click()
  const sealed = buyer.getByRole('dialog', { name: `Sealed for ${name}` })
  await expect(sealed).toBeVisible({ timeout: 20_000 })
  await sealed.getByRole('button', { name: 'Done' }).click()

  // Signing in elsewhere with that email brings the paid note along.
  await requestLink(page, email)
  const url = await waitForMagicLink(email)
  const mailContext = await browser.newContext()
  const mailPage = await mailContext.newPage()
  await mailPage.goto(url)
  await expectSignedIn(mailPage)
  const sheet = page.getByRole('dialog', { name: 'Sign in to Thankful' })
  await expect(sheet.getByRole('heading', { name: 'Signed in' })).toBeVisible({
    timeout: 20_000,
  })
  await page.keyboard.press('Escape')
  await page.reload()
  const card = page.locator('article', { hasText: `To ${name}` }).first()
  await expect(card).toBeVisible({ timeout: 10_000 })
  await expect(card.getByText('Birthday box')).toBeVisible()

  // Clean up: toss the paid note, then the account.
  await tossNote(page, name)
  await page.getByRole('button', { name: /Signed in as/ }).click()
  await sheet.getByRole('button', { name: 'Delete account' }).click()
  await sheet.getByRole('button', { name: 'Delete account' }).click()
  await expect(sheet).toBeHidden()
  await mailContext.close()
  await buyerContext.close()
})
