import { describe, expect, it } from 'vitest'
import { resolveAppOrigin } from '@/server/request-origin'

const url = 'http://127.0.0.1:3000/_serverFn/abc'
const FALLBACK = 'https://thankful-pi.vercel.app'

describe('resolveAppOrigin', () => {
  it('prefers the proxy headers on an allowed host', () => {
    const headers = new Headers({
      'x-forwarded-proto': 'https',
      'x-forwarded-host': 'thankful-pi.vercel.app',
    })
    expect(resolveAppOrigin({ headers, url })).toBe(
      'https://thankful-pi.vercel.app',
    )
  })

  it('accepts local origins and ignores unknown forwarded hosts', () => {
    expect(
      resolveAppOrigin({
        headers: new Headers({
          'x-forwarded-proto': 'http',
          'x-forwarded-host': 'localhost:4310',
        }),
        url,
      }),
    ).toBe('http://localhost:4310')
    expect(
      resolveAppOrigin(
        {
          headers: new Headers({
            'x-forwarded-proto': 'https',
            'x-forwarded-host': 'evil.example',
          }),
          url,
        },
        FALLBACK,
      ),
    ).toBe(FALLBACK)
  })

  it('falls back to the request url and then to the configured default', () => {
    expect(
      resolveAppOrigin({
        headers: new Headers(),
        url: 'http://localhost:4310/x',
      }),
    ).toBe('http://localhost:4310')
    expect(
      resolveAppOrigin({ headers: new Headers(), url: 'nonsense' }, FALLBACK),
    ).toBe(FALLBACK)
  })
})
