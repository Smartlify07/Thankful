import { describe, expect, it, vi } from 'vitest'
import { createResendMailer, RESEND_ENDPOINT } from '@/server/mail/resend'

function fakeFetch(response: Response) {
  return vi.fn(async () => response) as unknown as typeof fetch
}

describe('resend mailer', () => {
  it('POSTs the email with auth, JSON and a User-Agent', async () => {
    const fetchImpl = fakeFetch(
      new Response('{"id":"mail_1"}', { status: 200 }),
    )
    const mailer = createResendMailer({
      apiKey: 're_test',
      from: 'notes@smartlify.xyz',
      fetchImpl,
    })

    await mailer.send({
      to: 'ada@example.com',
      subject: 'Your Thankful sign-in link',
      text: 'Sign in: https://thankful.test/auth/verify?token=abc',
      html: '<p>Sign in</p>',
    })

    const calls = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls
    expect(calls).toHaveLength(1)
    const [url, init] = calls[0] as [string, RequestInit]
    expect(url).toBe(RESEND_ENDPOINT)
    expect(init.method).toBe('POST')
    const headers = init.headers as Record<string, string>
    expect(headers.Authorization).toBe('Bearer re_test')
    expect(headers['Content-Type']).toBe('application/json')
    expect(headers['User-Agent']).toBeTruthy()
    expect(JSON.parse(String(init.body))).toEqual({
      from: 'notes@smartlify.xyz',
      to: 'ada@example.com',
      subject: 'Your Thankful sign-in link',
      text: expect.stringContaining('/auth/verify?token=abc'),
      html: '<p>Sign in</p>',
    })
  })

  it('throws with the provider status when Resend rejects the email', async () => {
    const fetchImpl = fakeFetch(
      new Response('{"message":"Invalid from address"}', { status: 422 }),
    )
    const mailer = createResendMailer({
      apiKey: 're_test',
      from: 'notes@smartlify.xyz',
      fetchImpl,
    })
    await expect(
      mailer.send({ to: 'a@b.c', subject: 's', text: 't', html: 'h' }),
    ).rejects.toThrow(/422.*Invalid from address/)
  })
})
