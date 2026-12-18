import { describe, expect, it } from 'vitest'
import {
  ACTIVE_DRAFT_KEY,
  clearActiveDraft,
  readActiveDraft,
  writeActiveDraft,
} from '@/lib/active-draft'
import { createEmptyDraft } from '@/lib/draft-schema'
import type { DraftStorage } from '@/lib/active-draft'

function fakeStorage(initial: Record<string, string> = {}): DraftStorage {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
    removeItem: (key) => {
      data.delete(key)
    },
  }
}

describe('active draft snapshot', () => {
  it('round-trips the active sheet for a synchronous reload restore', () => {
    const storage = fakeStorage()
    const draft = {
      ...createEmptyDraft(),
      recipientName: 'Ada',
      body: 'Thank you for the soup on the greyest Tuesday.',
      design: {
        sheet: 'taped' as const,
        stickers: ['heart' as const],
        stamps: [
          {
            id: '11111111-1111-4111-8111-111111111111',
            stamp: 'wax-heart' as const,
            x: 0.4,
            y: 0.5,
            r: -6,
          },
        ],
      },
    }

    expect(writeActiveDraft(storage, draft)).toBe(true)
    expect(readActiveDraft(storage)).toEqual(draft)
    clearActiveDraft(storage)
    expect(readActiveDraft(storage)).toBeNull()
    expect(storage.getItem(ACTIVE_DRAFT_KEY)).toBeNull()
  })

  it('never throws on missing, corrupt or garbage storage', () => {
    expect(readActiveDraft(null)).toBeNull()
    expect(writeActiveDraft(null, createEmptyDraft())).toBe(false)
    expect(() => clearActiveDraft(null)).not.toThrow()

    const storage = fakeStorage({ [ACTIVE_DRAFT_KEY]: 'not json' })
    expect(readActiveDraft(storage)).toBeNull()

    const hostile = fakeStorage({
      [ACTIVE_DRAFT_KEY]: JSON.stringify({
        body: 'x'.repeat(5000),
        recipientName: 42,
        design: { sheet: 'neon', stickers: ['heart', 'nope', 7] },
      }),
    })
    const restored = readActiveDraft(hostile)
    expect(restored?.body).toBe('')
    expect(restored?.recipientName).toBe('')
    expect(restored?.design).toEqual({ sheet: 'classic', stickers: ['heart'] })
  })

  it('returns false instead of throwing when the quota is full', () => {
    const full: DraftStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
      removeItem: () => undefined,
    }
    expect(writeActiveDraft(full, createEmptyDraft())).toBe(false)
  })

  it('falls back to a snapshot without photo bytes when they blow the quota', () => {
    const data = new Map<string, string>()
    const tight: DraftStorage = {
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => {
        if (value.includes('data:image')) throw new Error('QuotaExceededError')
        data.set(key, value)
      },
      removeItem: (key) => {
        data.delete(key)
      },
    }
    const photoId = '11111111-1111-4111-8111-111111111111'
    const draft = {
      ...createEmptyDraft(),
      body: 'Text stays instant.',
      design: {
        sheet: 'taped' as const,
        stickers: [],
        photos: [{ id: photoId, x: 0.5, y: 0.5, w: 0.4, r: 0, aspect: 1.5 }],
      },
      photoData: { [photoId]: 'data:image/jpeg;base64,AAAA' },
    }
    expect(writeActiveDraft(tight, draft)).toBe(true)
    const restored = readActiveDraft(tight)
    expect(restored?.body).toBe('Text stays instant.')
    expect(restored?.design.photos).toEqual(draft.design.photos)
    expect(restored?.photoData).toBeUndefined()
  })
})
