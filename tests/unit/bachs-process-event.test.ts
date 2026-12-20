import { describe, expect, it } from 'vitest'
import type { BachsEvent, EventDeps } from '@/server/bachs/process-event'
import {
  processBachsEvent,
  readBachsEvent,
} from '@/server/bachs/process-event'

const reference = `tk-${'a'.repeat(32)}`

const event: BachsEvent = {
  id: 'evt_1',
  type: 'checkout.completed',
  createdAt: '2026-12-20T10:00:00Z',
  checkoutId: 'chk_1',
  reference,
}

function makeDeps(
  overrides: Partial<EventDeps> = {},
): EventDeps & { fulfilled: string[]; finished: string[] } {
  const fulfilled: string[] = []
  const finished: string[] = []
  return {
    fulfilled,
    finished,
    beginEvent: async () => 'new',
    findOrder: async () => ({
      reference,
      amountKobo: 50_000,
      currency: 'NGN',
      status: 'pending',
    }),
    getCheckout: async () => ({
      checkoutId: 'chk_1',
      reference,
      status: 'completed',
      amountKobo: 50_000,
      currency: 'NGN',
    }),
    fulfil: async () => {
      fulfilled.push(reference)
    },
    finish: async (_event, note) => {
      finished.push(note)
    },
    ...overrides,
  }
}

describe('readBachsEvent', () => {
  it('reads only the fields it acts on and ignores new ones', () => {
    expect(
      readBachsEvent({
        id: 'evt_1',
        type: 'collection.succeeded',
        created_at: '2026-12-20T10:00:00Z',
        something_new: true,
        data: { checkout_id: 'chk_1', reference, amount: '500.00' },
      }),
    ).toEqual({
      id: 'evt_1',
      type: 'collection.succeeded',
      createdAt: '2026-12-20T10:00:00Z',
      checkoutId: 'chk_1',
      reference,
    })
  })

  it('rejects an envelope without an id or type', () => {
    expect(readBachsEvent({ type: 'checkout.completed' })).toBeNull()
    expect(readBachsEvent(null)).toBeNull()
  })
})

describe('processBachsEvent', () => {
  it('ignores event types that cannot mean a payment', async () => {
    const deps = makeDeps()
    expect(
      await processBachsEvent({ ...event, type: 'payout.paid' }, deps),
    ).toBe('ignored')
    expect(deps.fulfilled).toEqual([])
  })

  it('does nothing for an event that was already finished', async () => {
    const deps = makeDeps({ beginEvent: async () => 'done' })
    expect(await processBachsEvent(event, deps)).toBe('duplicate')
    expect(deps.fulfilled).toEqual([])
  })

  it('marks the order paid only when the checkout is completed for the right money', async () => {
    const deps = makeDeps()
    expect(await processBachsEvent(event, deps)).toBe('paid')
    expect(deps.fulfilled).toEqual([reference])
  })

  it('leaves the event retryable while the checkout is still open', async () => {
    const deps = makeDeps({
      getCheckout: async () => ({
        checkoutId: 'chk_1',
        reference,
        status: 'open',
        amountKobo: 50_000,
        currency: 'NGN',
      }),
    })
    expect(await processBachsEvent(event, deps)).toBe('pending')
    expect(deps.finished).toEqual([])
    expect(deps.fulfilled).toEqual([])
  })

  it('never fulfils a short or wrong-currency payment', async () => {
    const short = makeDeps({
      getCheckout: async () => ({
        checkoutId: 'chk_1',
        reference,
        status: 'completed',
        amountKobo: 100,
        currency: 'NGN',
      }),
    })
    expect(await processBachsEvent(event, short)).toBe('mismatch')
    expect(short.fulfilled).toEqual([])

    const dollars = makeDeps({
      getCheckout: async () => ({
        checkoutId: 'chk_1',
        reference,
        status: 'completed',
        amountKobo: 50_000,
        currency: 'USD',
      }),
    })
    expect(await processBachsEvent(event, dollars)).toBe('mismatch')
    expect(dollars.fulfilled).toEqual([])
  })

  it('does not fulfil twice when the order is already paid', async () => {
    const deps = makeDeps({
      findOrder: async () => ({
        reference,
        amountKobo: 50_000,
        currency: 'NGN',
        status: 'paid',
      }),
    })
    expect(await processBachsEvent(event, deps)).toBe('paid')
    expect(deps.fulfilled).toEqual([])
    expect(deps.finished).toHaveLength(1)
  })

  it('records an event whose order is unknown instead of retrying forever', async () => {
    const deps = makeDeps({ findOrder: async () => null })
    expect(await processBachsEvent(event, deps)).toBe('unknown-order')
    expect(deps.finished).toEqual(['No matching order'])
  })

  it('ignores a payment with no checkout, such as a bare deposit', async () => {
    const deps = makeDeps()
    expect(
      await processBachsEvent(
        { ...event, type: 'collection.succeeded', checkoutId: null },
        deps,
      ),
    ).toBe('ignored')
    expect(deps.fulfilled).toEqual([])
  })
})
