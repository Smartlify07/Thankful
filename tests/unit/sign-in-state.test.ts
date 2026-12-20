import { describe, expect, it } from 'vitest'
import { generateOwnerKey } from '@/lib/owner-key'
import {
  clearPendingSignIn,
  newPendingSecret,
  PENDING_SIGN_IN_KEY,
  PENDING_SIGN_IN_TTL_MS,
  readPendingSignIn,
  writePendingSignIn,
} from '@/lib/sign-in-state'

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

describe('pending sign-in record', () => {
  it('round-trips a valid record and tolerates missing storage', () => {
    const storage = fakeStorage()
    const pending = {
      secret: newPendingSecret(),
      email: 'ada@example.com',
      createdAt: Date.now(),
    }
    writePendingSignIn(storage, pending)
    expect(readPendingSignIn(storage)).toEqual(pending)
    expect(readPendingSignIn(null)).toBeNull()
    expect(() => writePendingSignIn(null, pending)).not.toThrow()
    clearPendingSignIn(storage)
    expect(storage.getItem(PENDING_SIGN_IN_KEY)).toBeNull()
  })

  it('ignores corrupt, malformed and expired records', () => {
    const storage = fakeStorage({ [PENDING_SIGN_IN_KEY]: 'not json' })
    expect(readPendingSignIn(storage)).toBeNull()

    storage.setItem(
      PENDING_SIGN_IN_KEY,
      JSON.stringify({
        secret: 'short',
        email: 'a@b.c',
        createdAt: Date.now(),
      }),
    )
    expect(readPendingSignIn(storage)).toBeNull()

    storage.setItem(
      PENDING_SIGN_IN_KEY,
      JSON.stringify({
        secret: generateOwnerKey(),
        email: 'a@b.c',
        createdAt: Date.now() - PENDING_SIGN_IN_TTL_MS - 1,
      }),
    )
    expect(readPendingSignIn(storage)).toBeNull()
  })

  it('uses a fresh 43-char secret each time', () => {
    expect(newPendingSecret()).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(newPendingSecret()).not.toBe(newPendingSecret())
  })
})
