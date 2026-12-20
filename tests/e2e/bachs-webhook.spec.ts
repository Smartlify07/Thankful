import { createHmac } from 'node:crypto'
import { expect, test } from '@playwright/test'

const SECRET = 'whsec_e2e_thankful'

/** The X-Bachs-Signature-V2 shape: t={timestamp},v1={hmac of "timestamp.body"}. */
function sign(body: string, timestamp = Math.floor(Date.now() / 1000)): string {
  const digest = createHmac('sha256', SECRET)
    .update(`${timestamp}.${body}`)
    .digest('hex')
  return `t=${timestamp},v1=${digest}`
}

test('the Bachs webhook rejects a bad signature and accepts a signed event once', async ({
  request,
}) => {
  const eventId = `evt_e2e_${Date.now()}`
  const body = JSON.stringify({
    id: eventId,
    type: 'checkout.completed',
    created_at: new Date().toISOString(),
    organization_id: 'acct_e2e',
    data: {
      checkout_id: 'chk_e2e',
      reference: `tk-${'e'.repeat(32)}`,
      amount: '500.00',
      currency: 'NGN',
    },
  })
  const headers = { 'content-type': 'application/json' }

  const forged = await request.post('/api/bachs/webhook', {
    data: body,
    headers: { ...headers, 'x-bachs-signature-v2': 't=1,v1=deadbeef' },
  })
  expect(forged.status()).toBe(400)

  const stale = await request.post('/api/bachs/webhook', {
    data: body,
    headers: {
      ...headers,
      'x-bachs-signature-v2': sign(body, Math.floor(Date.now() / 1000) - 3600),
    },
  })
  expect(stale.status()).toBe(400)

  const accepted = await request.post('/api/bachs/webhook', {
    data: body,
    headers: { ...headers, 'x-bachs-signature-v2': sign(body) },
  })
  expect(accepted.status()).toBe(200)

  // The same event id again is a duplicate, not a second fulfilment.
  const duplicate = await request.post('/api/bachs/webhook', {
    data: body,
    headers: { ...headers, 'x-bachs-signature-v2': sign(body) },
  })
  expect(duplicate.status()).toBe(200)
})
