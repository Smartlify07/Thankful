import { describe, expect, it } from 'vitest'
import { ZodError } from 'zod'
import {
  createMessageInputSchema,
  DEFAULT_GIFT_DESIGN,
  deleteMyMessageInputSchema,
  giftDesignSchema,
  giftTokenInputSchema,
  giftViewSchema,
  markGiftOpenedInputSchema,
  shelfMessageSchema,
  STICKER_IDS,
  zodErrorMessage,
} from '@/lib/contracts'
import { generateGiftToken } from '@/lib/gift-token'
import { generateOwnerKey } from '@/lib/owner-key'

const ownerKey = generateOwnerKey()
const token = generateGiftToken()
const createdAt = '2026-12-16T10:00:00.000Z'

describe('giftDesignSchema', () => {
  it('fills defaults for an empty design', () => {
    expect(giftDesignSchema.parse({})).toEqual(DEFAULT_GIFT_DESIGN)
  })

  it('fills missing keys for a partial design', () => {
    expect(giftDesignSchema.parse({ sheet: 'ruled' })).toEqual({
      sheet: 'ruled',
      stickers: [],
    })
    expect(giftDesignSchema.parse({ stickers: ['heart', 'moon'] })).toEqual({
      sheet: 'classic',
      stickers: ['heart', 'moon'],
    })
  })

  it('accepts every sheet style and sticker id', () => {
    for (const sheet of ['classic', 'ruled', 'taped'] as const) {
      expect(
        giftDesignSchema.parse({ sheet, stickers: [...STICKER_IDS] }),
      ).toEqual({ sheet, stickers: [...STICKER_IDS] })
    }
  })

  it('rejects unknown sheets, stickers and non-array stickers', () => {
    expect(giftDesignSchema.safeParse({ sheet: 'neon' }).success).toBe(false)
    expect(giftDesignSchema.safeParse({ stickers: ['rocket'] }).success).toBe(
      false,
    )
    expect(giftDesignSchema.safeParse({ stickers: 'heart' }).success).toBe(
      false,
    )
    expect(
      giftDesignSchema.safeParse({ stickers: Array(25).fill('star') }).success,
    ).toBe(false)
  })

  it('returns fresh arrays per parse', () => {
    const first = giftDesignSchema.parse({})
    first.stickers.push('bolt')
    expect(giftDesignSchema.parse({}).stickers).toEqual([])
  })
})

describe('createMessageInputSchema', () => {
  it('trims strings, keeps inner newlines and applies defaults', () => {
    const parsed = createMessageInputSchema.parse({
      ownerKey,
      recipientName: '  Mira  ',
      body: '  line one\nline two  ',
    })
    expect(parsed.ownerKey).toBe(ownerKey)
    expect(parsed.recipientName).toBe('Mira')
    expect(parsed.senderName).toBe('')
    expect(parsed.body).toBe('line one\nline two')
    expect(parsed.design).toEqual(DEFAULT_GIFT_DESIGN)
  })

  it('rejects padded owner keys and malformed keys', () => {
    expect(
      createMessageInputSchema.safeParse({
        ownerKey: ` ${ownerKey} `,
        recipientName: 'Mira',
        body: 'Hi',
      }).success,
    ).toBe(false)
    for (const bad of [
      '',
      ownerKey.slice(0, 42),
      `${ownerKey}A`,
      ownerKey.replace(/[A-Za-z0-9_-]/g, '+'),
      12345,
      null,
    ]) {
      expect(
        createMessageInputSchema.safeParse({
          ownerKey: bad,
          recipientName: 'Mira',
          body: 'Hi',
        }).success,
      ).toBe(false)
    }
  })

  it('requires non-blank recipient and body', () => {
    const base = { ownerKey, recipientName: 'Mira', body: 'Thanks!' }
    expect(
      createMessageInputSchema.safeParse({ ...base, recipientName: '   ' })
        .success,
    ).toBe(false)
    expect(
      createMessageInputSchema.safeParse({ ...base, recipientName: '' })
        .success,
    ).toBe(false)
    expect(
      createMessageInputSchema.safeParse({ ...base, body: ' \n\t ' }).success,
    ).toBe(false)
    expect(
      createMessageInputSchema.safeParse({ ...base, body: '' }).success,
    ).toBe(false)
  })

  it('enforces trimmed length limits', () => {
    const base = { ownerKey, recipientName: 'Mira', body: 'Thanks!' }
    expect(
      createMessageInputSchema.safeParse({
        ...base,
        recipientName: ` ${'a'.repeat(60)} `,
      }).success,
    ).toBe(true)
    expect(
      createMessageInputSchema.safeParse({
        ...base,
        recipientName: 'a'.repeat(61),
      }).success,
    ).toBe(false)
    expect(
      createMessageInputSchema.safeParse({
        ...base,
        senderName: 'b'.repeat(61),
      }).success,
    ).toBe(false)
    expect(
      createMessageInputSchema.safeParse({ ...base, body: 'c'.repeat(2000) })
        .success,
    ).toBe(true)
    expect(
      createMessageInputSchema.safeParse({ ...base, body: 'c'.repeat(2001) })
        .success,
    ).toBe(false)
  })

  it('accepts an explicit design and rejects bad ones', () => {
    const base = { ownerKey, recipientName: 'Mira', body: 'Thanks!' }
    expect(
      createMessageInputSchema.parse({
        ...base,
        design: { sheet: 'taped', stickers: ['gift'] },
      }).design,
    ).toEqual({ sheet: 'taped', stickers: ['gift'] })
    expect(
      createMessageInputSchema.safeParse({ ...base, design: { sheet: 'wood' } })
        .success,
    ).toBe(false)
    expect(
      createMessageInputSchema.safeParse({
        ...base,
        design: { stickers: ['nope'] },
      }).success,
    ).toBe(false)
    expect(
      createMessageInputSchema.safeParse({ ...base, design: null }).success,
    ).toBe(false)
  })
})

describe('giftViewSchema', () => {
  const view = {
    token,
    recipientName: 'Mira',
    senderName: '',
    body: 'Thank you!',
    design: DEFAULT_GIFT_DESIGN,
    photoData: [],
    createdAt,
    opensAt: null,
    firstOpenedAt: null,
  }

  it('accepts a public gift view with null or ISO firstOpenedAt', () => {
    expect(giftViewSchema.parse(view)).toEqual(view)
    expect(
      giftViewSchema.parse({ ...view, firstOpenedAt: createdAt }).firstOpenedAt,
    ).toBe(createdAt)
  })

  it('rejects non-ISO dates and malformed tokens', () => {
    expect(
      giftViewSchema.safeParse({ ...view, createdAt: 'yesterday' }).success,
    ).toBe(false)
    expect(
      giftViewSchema.safeParse({ ...view, firstOpenedAt: 12 }).success,
    ).toBe(false)
    expect(giftViewSchema.safeParse({ ...view, token: 'short' }).success).toBe(
      false,
    )
    expect(
      giftViewSchema.safeParse({ ...view, design: { sheet: 'neon' } }).success,
    ).toBe(false)
  })
})

describe('shelfMessageSchema', () => {
  const row = {
    id: '8f14e45f-ceea-467f-a1d0-1a2b3c4d5e6f',
    token,
    recipientName: 'Mira',
    senderName: 'Sam',
    body: 'Thank you!',
    design: DEFAULT_GIFT_DESIGN,
    createdAt,
    expiresAt: null,
    opensAt: null,
    firstOpenedAt: createdAt,
    openCount: 0,
  }

  it('accepts a shelf row', () => {
    expect(shelfMessageSchema.parse(row)).toEqual(row)
  })

  it('rejects non-uuid ids, negative counts and bad dates', () => {
    expect(
      shelfMessageSchema.safeParse({ ...row, id: 'not-a-uuid' }).success,
    ).toBe(false)
    expect(
      shelfMessageSchema.safeParse({ ...row, openCount: -1 }).success,
    ).toBe(false)
    expect(
      shelfMessageSchema.safeParse({ ...row, openCount: 1.5 }).success,
    ).toBe(false)
    expect(
      shelfMessageSchema.safeParse({ ...row, expiresAt: 'never' }).success,
    ).toBe(false)
  })
})

describe('function input schemas', () => {
  it('validates token lookup input', () => {
    expect(giftTokenInputSchema.safeParse({ token }).success).toBe(true)
    expect(giftTokenInputSchema.safeParse({ token: 'abc' }).success).toBe(false)
  })

  it('trims and caps user-agent metadata at 200 chars', () => {
    const long = `  ${'U'.repeat(260)}  `
    const parsed = markGiftOpenedInputSchema.parse({
      token,
      meta: { ua: long },
    })
    expect(parsed.meta?.ua).toBe('U'.repeat(200))
    expect(markGiftOpenedInputSchema.parse({ token }).meta).toBeUndefined()
    expect(
      markGiftOpenedInputSchema.parse({ token, meta: {} }).meta?.ua,
    ).toBeUndefined()
    expect(markGiftOpenedInputSchema.safeParse({ token: 'bad' }).success).toBe(
      false,
    )
  })

  it('validates delete input', () => {
    const id = '8f14e45f-ceea-467f-a1d0-1a2b3c4d5e6f'
    expect(deleteMyMessageInputSchema.safeParse({ ownerKey, id }).success).toBe(
      true,
    )
    expect(
      deleteMyMessageInputSchema.safeParse({ ownerKey, id: '1' }).success,
    ).toBe(false)
    expect(
      deleteMyMessageInputSchema.safeParse({ ownerKey: 'nope', id }).success,
    ).toBe(false)
  })
})

describe('zodErrorMessage', () => {
  it('labels the first issue with its field and message', () => {
    const result = createMessageInputSchema.safeParse({
      ownerKey,
      recipientName: '',
      body: 'Hi',
    })
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.error.issues[0]?.message).toBe('Add who this note is for.')
    expect(zodErrorMessage(result.error)).toBe(
      'Recipient: Add who this note is for.',
    )
  })

  it('falls back when there are no issues', () => {
    const error = createMessageInputSchema.safeParse({
      ownerKey,
      recipientName: 'Mira',
      body: 'Hi',
    })
    expect(error.success).toBe(true)
    expect(zodErrorMessage(new ZodError([]))).toContain('could not be checked')
  })
})
