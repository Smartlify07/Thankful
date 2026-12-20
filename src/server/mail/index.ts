import { createMockMailer } from './mock'
import { createResendMailer } from './resend'
import type { Mailer } from './types'

export type { Mailer, MailMessage } from './types'

/** Sending is unavailable until a provider key and from-address are set. */
export class MailNotConfiguredError extends Error {
  readonly code = 'MAIL_NOT_CONFIGURED'
  constructor() {
    super('Email is not set up yet. Try again later.')
    this.name = 'MailNotConfiguredError'
  }
}

/**
 * Resend in production; a file-backed outbox when MAIL_MOCK=1 (local runs and
 * e2e). Never silently mocks: a deployment without a key fails loudly.
 */
export function mailerFromEnv(env: NodeJS.ProcessEnv = process.env): Mailer {
  if (env.MAIL_MOCK === '1') {
    return createMockMailer({
      outboxDir: env.MAIL_OUTBOX_DIR ?? '.mail-outbox',
    })
  }
  const apiKey = env.RESEND_API_KEY
  const from = env.MAIL_FROM
  if (!apiKey || !from) throw new MailNotConfiguredError()
  return createResendMailer({ apiKey, from })
}
