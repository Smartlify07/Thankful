import { describe, expect, it } from 'vitest'
import { publicReturnUrls } from '@/lib/payment-return'

describe('publicReturnUrls', () => {
  it('omits return URLs on a local origin, which Bachs refuses', () => {
    expect(publicReturnUrls('http://localhost:4310')).toEqual({})
    expect(publicReturnUrls('http://127.0.0.1:4311')).toEqual({})
    expect(publicReturnUrls('http://[::1]:4310')).toEqual({})
    expect(publicReturnUrls('http://studio.local')).toEqual({})
  })

  it('returns to the app root on a public https origin', () => {
    expect(publicReturnUrls('https://thankful-pi.vercel.app')).toEqual({
      successUrl: 'https://thankful-pi.vercel.app/',
      cancelUrl: 'https://thankful-pi.vercel.app/',
    })
  })

  it('omits them for plain http or an unparseable origin', () => {
    expect(publicReturnUrls('http://thankful.example.com')).toEqual({})
    expect(publicReturnUrls('not a url')).toEqual({})
  })
})
