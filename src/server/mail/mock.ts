import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Mailer, MailMessage } from './types'

export type MockMailerOptions = {
  outboxDir: string
  now?: () => number
  log?: (line: string) => void
}

/**
 * Dev/e2e stand-in for Resend: every email becomes a JSON file in the outbox
 * (and a console line), so tests can read the magic link back.
 */
export function createMockMailer(options: MockMailerOptions): Mailer {
  const now = options.now ?? Date.now
  const log = options.log ?? ((line: string) => console.log(line))
  let sequence = 0
  return {
    async send(message: MailMessage): Promise<void> {
      sequence += 1
      const stamp = now()
      await mkdir(options.outboxDir, { recursive: true })
      const file = join(options.outboxDir, `${stamp}-${sequence}.json`)
      await writeFile(
        file,
        JSON.stringify(
          { ...message, createdAt: new Date(stamp).toISOString() },
          null,
          2,
        ),
      )
      log(`[mail] ${message.subject} -> ${message.to} (${file})`)
    },
  }
}
