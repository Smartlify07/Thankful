import { describe, expect, it } from 'vitest'
import {
  magicLinkMail,
  magicLinkUrl,
  MAGIC_LINK_SUBJECT,
} from '@/server/mail/magic-link'

describe('magic link mail', () => {
  it('carries the encoded link in text and html', () => {
    const url = magicLinkUrl('abc-_123', 'https://thankful.example')
    expect(url).toBe('https://thankful.example/auth/verify?token=abc-_123')
    const mail = magicLinkMail('ada@example.com', url)
    expect(mail.to).toBe('ada@example.com')
    expect(mail.subject).toBe(MAGIC_LINK_SUBJECT)
    expect(mail.text).toContain(url)
    expect(mail.html).toContain(`href="${url}"`)
  })

  it('escapes tokens that need encoding', () => {
    const url = magicLinkUrl('a/b+c', 'https://thankful.example')
    expect(url).toBe('https://thankful.example/auth/verify?token=a%2Fb%2Bc')
  })
})
