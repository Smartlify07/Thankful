import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockMailer } from '@/server/mail/mock'

const dirs: string[] = []

async function outboxDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'thankful-mail-'))
  dirs.push(dir)
  return dir
}

afterEach(async () => {
  await Promise.all(
    dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
  )
})

describe('mock mailer', () => {
  it('writes each email to the outbox as JSON and logs a line', async () => {
    const dir = await outboxDir()
    const lines: string[] = []
    const mailer = createMockMailer({
      outboxDir: dir,
      now: () => 1_700_000_000_000,
      log: (line) => lines.push(line),
    })

    await mailer.send({
      to: 'ada@example.com',
      subject: 'Your Thankful sign-in link',
      text: 'Sign in: https://thankful.test/auth/verify?token=abc',
      html: '<p>Sign in</p>',
    })

    const files = await readdir(dir)
    expect(files).toHaveLength(1)
    const saved = JSON.parse(await readFile(join(dir, files[0]), 'utf8'))
    expect(saved).toMatchObject({
      to: 'ada@example.com',
      subject: 'Your Thankful sign-in link',
      text: expect.stringContaining('/auth/verify?token=abc'),
      createdAt: '2023-11-14T22:13:20.000Z',
    })
    expect(lines[0]).toContain('ada@example.com')
  })

  it('keeps every email when several are sent', async () => {
    const dir = await outboxDir()
    const mailer = createMockMailer({ outboxDir: dir, log: () => undefined })
    await mailer.send({
      to: 'one@example.com',
      subject: 's',
      text: 't',
      html: 'h',
    })
    await mailer.send({
      to: 'two@example.com',
      subject: 's',
      text: 't',
      html: 'h',
    })
    const files = await readdir(dir)
    expect(files).toHaveLength(2)
  })
})
