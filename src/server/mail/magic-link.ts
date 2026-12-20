import type { MailMessage } from './types'

export const MAGIC_LINK_SUBJECT = 'Your Thankful sign-in link'

/** The link that lands in the email: one token, one verify page. */
export function magicLinkUrl(token: string, origin: string): string {
  return `${origin}/auth/verify?token=${encodeURIComponent(token)}`
}

/** The sign-in email. `url` is built server-side, so it is safe in HTML. */
export function magicLinkMail(to: string, url: string): MailMessage {
  return {
    to,
    subject: MAGIC_LINK_SUBJECT,
    text: [
      'Sign in to Thankful:',
      url,
      '',
      'The link works once and expires in 15 minutes.',
      'If you did not ask for it, ignore this email.',
    ].join('\n'),
    html: [
      '<p>Sign in to Thankful:</p>',
      `<p><a href="${url}">Open your sign-in link</a></p>`,
      '<p>The link works once and expires in 15 minutes. If you did not ask for it, ignore this email.</p>',
    ].join(''),
  }
}
