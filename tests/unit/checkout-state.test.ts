import { describe, expect, it } from 'vitest'
import {
  clearPendingCheckout,
  PENDING_CHECKOUT_KEY,
  readCheckoutEmail,
  readPendingCheckout,
  writeCheckoutEmail,
  writePendingCheckout,
} from '@/lib/checkout-state'

function fakeStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial))
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => {
      data.delete(key)
    },
    setItem: (key, value) => {
      data.set(key, value)
    },
  }
}

const reference = `tk-${'b'.repeat(32)}`

describe('pending checkout record', () => {
  it('round-trips a valid record and survives when storage is missing', () => {
    const storage = fakeStorage()
    writePendingCheckout(storage, {
      reference,
      draftId: 'draft-1',
      createdAt: Date.now(),
    })
    expect(readPendingCheckout(storage)).toEqual({
      reference,
      draftId: 'draft-1',
      createdAt: expect.any(Number),
    })
    expect(() =>
      writePendingCheckout(null, { reference, draftId: 'draft-1', createdAt: 0 }),
    ).not.toThrow()
    expect(readPendingCheckout(null)).toBeNull()
  })

  it('ignores corrupt, foreign and expired records', () => {
    const old = JSON.stringify({
      reference,
      draftId: 'draft-1',
      createdAt: Date.now() - 25 * 60 * 60 * 1000,
    })
    const storage = fakeStorage({ [PENDING_CHECKOUT_KEY]: 'not json' })
    storage.setItem(
      PENDING_CHECKOUT_KEY,
      JSON.stringify({ reference: 'nope', draftId: 'draft-1', createdAt: Date.now() }),
    )
    expect(readPendingCheckout(storage)).toBeNull()
    storage.setItem(PENDING_CHECKOUT_KEY, old)
    expect(readPendingCheckout(storage)).toBeNull()
    clearPendingCheckout(storage)
    expect(storage.getItem(PENDING_CHECKOUT_KEY)).toBeNull()
  })
})

describe('saved checkout email', () => {
  it('remembers the last email on the device', () => {
    const storage = fakeStorage()
    expect(readCheckoutEmail(storage)).toBe('')
    writeCheckoutEmail(storage, 'ada@example.com')
    expect(readCheckoutEmail(storage)).toBe('ada@example.com')
  })
})
