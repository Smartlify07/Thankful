import { describe, expect, it } from 'vitest'
import {
  MAX_BODY,
  createMessageInputSchema,
  giftDesignSchema,
  photoPlacementSchema,
  photoUploadSchema,
  stampPlacementSchema,
  startCheckoutInputSchema,
} from '@/lib/contracts'
import { MAX_PHOTO_DATA_URL, MAX_PHOTOS } from '@/lib/photos'
import { generateOwnerKey } from '@/lib/owner-key'

const ownerKey = generateOwnerKey()
const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const jpeg = `data:image/jpeg;base64,${'A'.repeat(32)}`

const stamp = (n: number, kind = 'heart') => ({
  id: id(n),
  stamp: kind,
  x: 0.4,
  y: 0.6,
  r: -4,
})

const photo = (n: number) => ({
  id: id(n),
  x: 0.5,
  y: 0.4,
  w: 0.45,
  r: 3,
  aspect: 1.5,
})

describe('stampPlacementSchema', () => {
  it('accepts ink stamps and rejects unknown ids or out-of-range values', () => {
    expect(stampPlacementSchema.safeParse(stamp(1, 'smiley')).success).toBe(
      true,
    )
    expect(stampPlacementSchema.safeParse(stamp(1, 'smiley')).success).toBe(
      true,
    )
    expect(stampPlacementSchema.safeParse(stamp(1, 'wax-heart')).success).toBe(
      true,
    )
    expect(stampPlacementSchema.safeParse(stamp(1, 'rocket')).success).toBe(
      false,
    )
    expect(
      stampPlacementSchema.safeParse({ ...stamp(1), x: 1.2 }).success,
    ).toBe(false)
    expect(
      stampPlacementSchema.safeParse({ ...stamp(1), y: -0.1 }).success,
    ).toBe(false)
    expect(stampPlacementSchema.safeParse({ ...stamp(1), r: 60 }).success).toBe(
      false,
    )
    expect(
      stampPlacementSchema.safeParse({ ...stamp(1), id: 'nope' }).success,
    ).toBe(false)
  })
})

describe('giftDesignSchema stamps & photos', () => {
  it('omits stamps/photos when absent and accepts valid placements', () => {
    expect(giftDesignSchema.parse({})).toEqual({
      sheet: 'classic',
      stickers: [],
    })
    const parsed = giftDesignSchema.parse({
      stamps: [stamp(1), stamp(2, 'wax-star')],
      photos: [photo(1), photo(2)],
    })
    expect(parsed.stamps).toHaveLength(2)
    expect(parsed.photos).toHaveLength(2)
    expect(parsed.photos?.[0]).toEqual(photo(1))
  })

  it('allows three free ink stamps, lots of paid ones, but not a fourth ink stamp', () => {
    const threeInk = giftDesignSchema.safeParse({
      stamps: [stamp(1), stamp(2, 'star'), stamp(3, 'flower')],
    })
    expect(threeInk.success).toBe(true)
    const fourInk = giftDesignSchema.safeParse({
      stamps: [
        stamp(1),
        stamp(2, 'star'),
        stamp(3, 'flower'),
        stamp(4, 'bolt'),
      ],
    })
    expect(fourInk.success).toBe(false)
    const paid = giftDesignSchema.safeParse({
      stamps: Array.from({ length: 12 }, (_, i) => stamp(i + 20, 'wax-star')),
    })
    expect(paid.success).toBe(true)
    const tooMany = giftDesignSchema.safeParse({
      stamps: Array.from({ length: 25 }, (_, i) => stamp(i + 1, 'foil-love')),
    })
    expect(tooMany.success).toBe(false)
  })

  it('rejects duplicate stamp or photo ids and more than three photos', () => {
    expect(
      giftDesignSchema.safeParse({ stamps: [stamp(1), stamp(1, 'star')] })
        .success,
    ).toBe(false)
    expect(
      giftDesignSchema.safeParse({ photos: [photo(1), photo(1)] }).success,
    ).toBe(false)
    expect(
      giftDesignSchema.safeParse({
        photos: Array.from({ length: MAX_PHOTOS + 1 }, (_, i) => photo(i + 1)),
      }).success,
    ).toBe(false)
  })
})

describe('photoPlacementSchema & photoUploadSchema', () => {
  it('bounds size, tilt and aspect ratio', () => {
    expect(photoPlacementSchema.safeParse(photo(1)).success).toBe(true)
    expect(
      photoPlacementSchema.safeParse({ ...photo(1), w: 0.05 }).success,
    ).toBe(false)
    expect(
      photoPlacementSchema.safeParse({ ...photo(1), w: 0.95 }).success,
    ).toBe(false)
    expect(
      photoPlacementSchema.safeParse({ ...photo(1), r: 200 }).success,
    ).toBe(false)
    expect(
      photoPlacementSchema.safeParse({ ...photo(1), aspect: 0.1 }).success,
    ).toBe(false)
  })

  it('only accepts processed JPEG/PNG/WebP data URLs up to the size cap', () => {
    expect(
      photoUploadSchema.safeParse({ id: id(1), dataUrl: jpeg }).success,
    ).toBe(true)
    expect(
      photoUploadSchema.safeParse({
        id: id(1),
        dataUrl: `data:image/webp;base64,${'A'.repeat(16)}`,
      }).success,
    ).toBe(true)
    expect(
      photoUploadSchema.safeParse({
        id: id(1),
        dataUrl: 'https://x.test/a.jpg',
      }).success,
    ).toBe(false)
    expect(
      photoUploadSchema.safeParse({
        id: id(1),
        dataUrl: 'data:image/svg+xml;base64,AAAA',
      }).success,
    ).toBe(false)
    expect(
      photoUploadSchema.safeParse({
        id: id(1),
        dataUrl: `data:image/jpeg;base64,${'A'.repeat(MAX_PHOTO_DATA_URL)}`,
      }).success,
    ).toBe(false)
  })
})

describe('createMessageInputSchema with photos', () => {
  const base = { ownerKey, recipientName: 'Mira', body: 'Thanks!' }

  it('accepts a photo note when placements and bytes match', () => {
    const parsed = createMessageInputSchema.safeParse({
      ...base,
      design: { photos: [photo(1), photo(2)] },
      photos: [
        { id: id(1), dataUrl: jpeg },
        { id: id(2), dataUrl: jpeg },
      ],
    })
    expect(parsed.success).toBe(true)
  })

  it('rejects missing, extra or mismatched photo bytes', () => {
    expect(
      createMessageInputSchema.safeParse({
        ...base,
        design: { photos: [photo(1)] },
      }).success,
    ).toBe(false)
    expect(
      createMessageInputSchema.safeParse({
        ...base,
        photos: [{ id: id(1), dataUrl: jpeg }],
      }).success,
    ).toBe(false)
    expect(
      createMessageInputSchema.safeParse({
        ...base,
        design: { photos: [photo(1)] },
        photos: [{ id: id(2), dataUrl: jpeg }],
      }).success,
    ).toBe(false)
  })

  it('still validates a long note body alongside decorative stamps', () => {
    expect(
      createMessageInputSchema.safeParse({
        ...base,
        body: 'a'.repeat(MAX_BODY),
        design: { stamps: [stamp(1), stamp(2, 'postmark')] },
      }).success,
    ).toBe(true)
  })
})

describe('startCheckoutInputSchema', () => {
  it('carries the design and optional lock time for server pricing', () => {
    const parsed = startCheckoutInputSchema.safeParse({
      ownerKey,
      email: 'ada@example.com',
      design: { stamps: [stamp(1, 'wax-heart')], photos: [photo(1)] },
      opensAt: '2026-12-25T07:00:00.000Z',
    })
    expect(parsed.success).toBe(true)
    expect(
      startCheckoutInputSchema.safeParse({
        ownerKey,
        email: 'not-an-email',
        design: {},
      }).success,
    ).toBe(false)
  })
})
