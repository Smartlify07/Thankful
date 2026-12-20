import { describe, expect, it } from 'vitest'
import {
  displayNameFromEmail,
  normalizeCheckoutStatus,
} from '@/server/bachs/client'

describe('normalizeCheckoutStatus', () => {
  it('keeps only the states Thankful acts on', () => {
    expect(normalizeCheckoutStatus('completed')).toBe('completed')
    expect(normalizeCheckoutStatus('expired')).toBe('expired')
    expect(normalizeCheckoutStatus('open')).toBe('open')
    expect(normalizeCheckoutStatus('something_new')).toBe('unknown')
  })
})

describe('displayNameFromEmail', () => {
  it('turns the local part into a readable name', () => {
    expect(displayNameFromEmail('ada.obi@example.com')).toBe('ada obi')
    expect(displayNameFromEmail('ngozi_okafor@example.com')).toBe('ngozi okafor')
    expect(displayNameFromEmail('tunde@example.com')).toBe('tunde')
  })

  it('falls back to the email when the local part is empty', () => {
    expect(displayNameFromEmail('@example.com')).toBe('@example.com')
  })
})
