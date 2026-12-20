import type { Mailer, MailMessage } from './types'

export const RESEND_ENDPOINT = 'https://api.resend.com/emails'

export type ResendMailerOptions = {
  apiKey: string
  from: string
  fetchImpl?: typeof fetch
}

/** Resend's HTTP API (no SDK): POST /emails with a bearer key. */
export function createResendMailer(options: ResendMailerOptions): Mailer {
  const fetchImpl = options.fetchImpl ?? fetch
  return {
    async send(message: MailMessage): Promise<void> {
      const response = await fetchImpl(RESEND_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${options.apiKey}`,
          'Content-Type': 'application/json',
          // Resend rejects plain fetches without a User-Agent (403, code 1010).
          'User-Agent': 'thankful/1.0',
        },
        body: JSON.stringify({
          from: options.from,
          to: message.to,
          subject: message.subject,
          text: message.text,
          html: message.html,
        }),
      })
      if (!response.ok) {
        const detail = await response.text().catch(() => '')
        throw new Error(
          `Resend rejected the email (${response.status})${detail ? `: ${detail}` : ''}`,
        )
      }
    },
  }
}
