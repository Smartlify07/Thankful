import { describe, expect, it } from 'vitest'
import {
  DRAFT_LIMITS,
  cloneDraft,
  createEmptyDraft,
  draftSchema,
  giftDesignSchema,
  normalizeDraft,
} from '@/lib/draft-schema'
import type { Draft } from '@/lib/draft-schema'
import { sortDraftsNewestFirst } from '@/lib/drafts'

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function validDraft(overrides: Partial<Draft> = {}): Draft {
  const draft = createEmptyDraft()
  return { ...draft, ...overrides }
}

describe('giftDesignSchema', () => {
  it('defaults to a classic sheet with no stickers', () => {
    expect(giftDesignSchema.parse({})).toEqual({
      sheet: 'classic',
      stickers: [],
    })
  })

  it('accepts classic, ruled and taped sheets with sticker ids', () => {
    for (const sheet of ['classic', 'ruled', 'taped'] as const) {
      expect(
        giftDesignSchema.parse({ sheet, stickers: ['heart', 'star'] }),
      ).toEqual({ sheet, stickers: ['heart', 'star'] })
    }
  })

  it('rejects unknown sheets, non-string stickers and too many stickers', () => {
    expect(giftDesignSchema.safeParse({ sheet: 'neon' }).success).toBe(false)
    expect(giftDesignSchema.safeParse({ stickers: ['heart', 4] }).success).toBe(
      false,
    )
    expect(giftDesignSchema.safeParse({ stickers: [''] }).success).toBe(false)
    expect(
      giftDesignSchema.safeParse({
        stickers: ['x'.repeat(DRAFT_LIMITS.stickerId + 1)],
      }).success,
    ).toBe(false)
    expect(
      giftDesignSchema.safeParse({
        stickers: Array.from(
          { length: DRAFT_LIMITS.stickers + 1 },
          () => 'heart',
        ),
      }).success,
    ).toBe(false)
  })
})

describe('draftSchema', () => {
  it('fills optional text and design defaults', () => {
    const { id, createdAt, updatedAt } = createEmptyDraft()
    const parsed = draftSchema.parse({ id, createdAt, updatedAt })
    expect(parsed).toEqual({
      id,
      recipientName: '',
      senderName: '',
      body: '',
      design: { sheet: 'classic', stickers: [] },
      createdAt,
      updatedAt,
    })
  })

  it('accepts text at the max lengths and rejects one character over', () => {
    const atLimit = draftSchema.safeParse(
      validDraft({
        recipientName: 'a'.repeat(DRAFT_LIMITS.name),
        senderName: 'b'.repeat(DRAFT_LIMITS.name),
        body: 'c'.repeat(DRAFT_LIMITS.body),
      }),
    )
    expect(atLimit.success).toBe(true)

    expect(
      draftSchema.safeParse(
        validDraft({ recipientName: 'a'.repeat(DRAFT_LIMITS.name + 1) }),
      ).success,
    ).toBe(false)
    expect(
      draftSchema.safeParse(
        validDraft({ senderName: 'b'.repeat(DRAFT_LIMITS.name + 1) }),
      ).success,
    ).toBe(false)
    expect(
      draftSchema.safeParse(
        validDraft({ body: 'c'.repeat(DRAFT_LIMITS.body + 1) }),
      ).success,
    ).toBe(false)
  })

  it('requires a uuid id and ISO timestamps', () => {
    expect(
      draftSchema.safeParse(validDraft({ id: 'not-a-uuid' })).success,
    ).toBe(false)
    expect(
      draftSchema.safeParse(validDraft({ createdAt: 'yesterday' })).success,
    ).toBe(false)
    expect(
      draftSchema.safeParse(validDraft({ updatedAt: '2026-12-16' })).success,
    ).toBe(false)
  })

  it('validates the nested design', () => {
    expect(
      draftSchema.safeParse(
        validDraft({ design: { sheet: 'taped', stickers: ['heart'] } }),
      ).success,
    ).toBe(true)
    expect(
      draftSchema.safeParse(
        validDraft({
          design: { sheet: 'neon' as never, stickers: [] },
        }),
      ).success,
    ).toBe(false)
  })
})

describe('createEmptyDraft', () => {
  it('returns a valid blank draft with matching timestamps', () => {
    const draft = createEmptyDraft()
    expect(draft.id).toMatch(UUID_RE)
    expect(draft.recipientName).toBe('')
    expect(draft.senderName).toBe('')
    expect(draft.body).toBe('')
    expect(draft.design).toEqual({ sheet: 'classic', stickers: [] })
    expect(draft.createdAt).toBe(draft.updatedAt)
    expect(Number.isNaN(Date.parse(draft.createdAt))).toBe(false)
    expect(draftSchema.safeParse(draft).success).toBe(true)
  })

  it('gives every draft a unique id', () => {
    const ids = new Set(Array.from({ length: 50 }, () => createEmptyDraft().id))
    expect(ids.size).toBe(50)
  })
})

describe('normalizeDraft', () => {
  it('never throws and returns a valid blank draft for garbage input', () => {
    for (const garbage of [null, undefined, 'hello', 42, [], true]) {
      const draft = normalizeDraft(garbage)
      expect(draftSchema.safeParse(draft).success).toBe(true)
      expect(draft.id).toMatch(UUID_RE)
      expect(draft.body).toBe('')
      expect(draft.design).toEqual({ sheet: 'classic', stickers: [] })
    }
  })

  it('keeps valid fields and fills the missing ones', () => {
    const base = createEmptyDraft()
    const draft = normalizeDraft({
      id: base.id,
      body: 'Thanks for the soup!',
      createdAt: base.createdAt,
    })
    expect(draft.id).toBe(base.id)
    expect(draft.body).toBe('Thanks for the soup!')
    expect(draft.recipientName).toBe('')
    expect(draft.senderName).toBe('')
    expect(draft.createdAt).toBe(base.createdAt)
    expect(draft.updatedAt).toBe(base.createdAt)
    expect(draft.design).toEqual({ sheet: 'classic', stickers: [] })
  })

  it('drops invalid values instead of storing broken drafts', () => {
    const draft = normalizeDraft({
      id: 'nope',
      recipientName: 'r'.repeat(DRAFT_LIMITS.name + 1),
      senderName: 99,
      body: 'b'.repeat(DRAFT_LIMITS.body + 1),
      design: {
        sheet: 'neon',
        stickers: ['heart', 7, '', 'x'.repeat(40), 'star'],
      },
      createdAt: 'not-a-date',
      updatedAt: 'also-not-a-date',
    })
    expect(draft.id).toMatch(UUID_RE)
    expect(draft.recipientName).toBe('')
    expect(draft.senderName).toBe('')
    expect(draft.body).toBe('')
    expect(draft.design).toEqual({
      sheet: 'classic',
      stickers: ['heart', 'star'],
    })
    expect('strip' in draft).toBe(false)
    expect(draftSchema.safeParse(draft).success).toBe(true)
    expect(Number.isNaN(Date.parse(draft.createdAt))).toBe(false)
    expect(draft.updatedAt).toBe(draft.createdAt)
  })

  it('caps overflowed sticker lists', () => {
    const draft = normalizeDraft({
      design: {
        sheet: 'ruled',
        stickers: Array.from({ length: 40 }, () => 'heart'),
      },
    })
    expect(draft.design.sheet).toBe('ruled')
    expect(draft.design.stickers).toHaveLength(DRAFT_LIMITS.stickers)
  })
})

describe('stamps, photos and photo bytes in drafts', () => {
  const uuid = (n: number) =>
    `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
  const dataUrl = `data:image/jpeg;base64,${'A'.repeat(40)}`
  const stamp = (n: number, kind: string) => ({
    id: uuid(n),
    stamp: kind,
    x: 0.5,
    y: 0.5,
    r: 0,
  })
  const photo = (n: number) => ({
    id: uuid(n),
    x: 0.5,
    y: 0.5,
    w: 0.4,
    r: 0,
    aspect: 1.5,
  })

  it('keeps valid art and drops duplicates, junk and bad photo bytes', () => {
    const draft = normalizeDraft({
      design: {
        sheet: 'taped',
        stickers: ['heart', 'nope'],
        stamps: [
          stamp(1, 'heart'),
          stamp(2, 'star'),
          stamp(3, 'flower'),
          stamp(4, 'bolt'),
          stamp(5, 'wax-heart'),
          stamp(5, 'wax-star'),
          { id: uuid(6), stamp: 'nope', x: 0.5, y: 0.5, r: 0 },
          { id: uuid(7), stamp: 'heart', x: 9, y: 0.5, r: 0 },
        ],
        photos: [photo(10), photo(11), photo(12), photo(13), photo(10)],
      },
      photoData: {
        [uuid(10)]: dataUrl,
        [uuid(13)]: dataUrl,
        [uuid(99)]: dataUrl,
        [uuid(11)]: 'https://evil.test/x.jpg',
      },
    })
    expect(draft.design.sheet).toBe('taped')
    expect(draft.design.stickers).toEqual(['heart'])
    expect(draft.design.stamps?.map((s) => s.id)).toEqual([
      uuid(1),
      uuid(2),
      uuid(3),
      uuid(4),
      uuid(5),
    ])
    expect(draft.design.photos?.map((p) => p.id)).toEqual([
      uuid(10),
      uuid(11),
      uuid(12),
    ])
    expect(draft.photoData).toEqual({ [uuid(10)]: dataUrl })
    expect(draftSchema.safeParse(draft).success).toBe(true)
  })

  it('omits stamps/photos/photoData keys when there is no art', () => {
    const draft = normalizeDraft({
      design: { sheet: 'classic', stickers: [], stamps: [], photos: [] },
      photoData: {},
    })
    expect(draft.design).toEqual({ sheet: 'classic', stickers: [] })
    expect('photoData' in draft).toBe(false)
  })

  it('validates photo data keys and caps them at three in the draft schema', () => {
    const base = createEmptyDraft()
    expect(
      draftSchema.safeParse({ ...base, photoData: { nope: dataUrl } }).success,
    ).toBe(false)
    expect(
      draftSchema.safeParse({
        ...base,
        photoData: Object.fromEntries(
          [1, 2, 3, 4].map((n) => [uuid(n), dataUrl]),
        ),
      }).success,
    ).toBe(false)
  })

  it('cloneDraft deep-copies stamps, photos and photo bytes', () => {
    const draft = normalizeDraft({
      design: { stamps: [stamp(1, 'wax-heart')], photos: [photo(2)] },
      photoData: { [uuid(2)]: dataUrl },
    })
    const copy = cloneDraft(draft)
    expect(copy).toEqual(draft)
    copy.design.stamps![0].x = 0.9
    copy.design.photos![0].w = 0.2
    copy.photoData![uuid(2)] = dataUrl
    copy.photoData = {}
    expect(draft.design.stamps![0].x).toBe(0.5)
    expect(draft.design.photos![0].w).toBe(0.4)
    expect(draft.photoData?.[uuid(2)]).toBe(dataUrl)
  })
})

describe('sortDraftsNewestFirst', () => {
  it('orders by updatedAt descending without mutating the input', () => {
    const older = validDraft({ updatedAt: '2026-12-14T10:00:00.000Z' })
    const newer = validDraft({ updatedAt: '2026-12-16T10:00:00.000Z' })
    const middle = validDraft({ updatedAt: '2026-12-15T10:00:00.000Z' })
    const input = [older, newer, middle]

    expect(sortDraftsNewestFirst(input).map((d) => d.id)).toEqual([
      newer.id,
      middle.id,
      older.id,
    ])
    expect(input.map((d) => d.id)).toEqual([older.id, newer.id, middle.id])
  })
})
