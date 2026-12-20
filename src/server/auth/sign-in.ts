import { getRequestIP } from '@tanstack/react-start/server'
import { magicLinkMail, magicLinkUrl } from '@/server/mail/magic-link'
import { mailerFromEnv } from '@/server/mail'
import { getDb } from '@/server/db'
import { requestOrigin } from '@/server/request-origin'
import {
  claimMagicLink,
  confirmMagicLink,
  countMagicLinksSinceForAccount,
  countMagicLinksSinceForIp,
  deleteExpiredMagicLinks,
  findAccountById,
  findMagicLinkByTokenHash,
  findOrCreateAccountByEmail,
  findPendingMagicLink,
  insertMagicLink,
  listOrderDeviceHashesByEmail,
  upsertAccountDevice,
} from '@/server/repositories/accounts'
import type { Db } from '@/server/repositories/accounts'
import { createSession, currentAccount } from './session'
import { generateSecret, hashSecret } from './secrets'

export const MAGIC_LINK_TTL_MS = 15 * 60 * 1000
export const AUTH_RATE_WINDOW_MS = 60 * 60 * 1000
export const MAGIC_LINK_RATE_MAX = 5
export const MAGIC_LINK_IP_RATE_MAX = 20

/** The IP budget can be raised for a deployment (the e2e server does this). */
function ipRateMax(env: NodeJS.ProcessEnv = process.env): number {
  const raw = Number(env.MAGIC_LINK_IP_RATE_MAX)
  return Number.isFinite(raw) && raw > 0 ? raw : MAGIC_LINK_IP_RATE_MAX
}

export type SignInResult =
  | { ok: true; email: string }
  | { ok: false; reason: 'invalid' | 'expired' | 'used' }

function requestIpHash(): string | null {
  try {
    const ip = getRequestIP()
    return ip ? hashSecret(ip) : null
  } catch {
    return null
  }
}

/**
 * Emails a sign-in link. Unknown emails and rate limits look identical to a
 * normal request (no enumeration). A provider failure is reported to the
 * caller: it says nothing about whether the email has an account.
 */
export async function requestSignIn(input: {
  email: string
  pendingHash: string
  ownerKeyHash: string
}): Promise<void> {
  const db = getDb()
  const account = await findOrCreateAccountByEmail(db, input.email)
  const since = new Date(Date.now() - AUTH_RATE_WINDOW_MS)
  const forAccount = await countMagicLinksSinceForAccount(db, account.id, since)
  if (forAccount >= MAGIC_LINK_RATE_MAX) return
  const ipHash = requestIpHash()
  if (ipHash) {
    const forIp = await countMagicLinksSinceForIp(db, ipHash, since)
    if (forIp >= ipRateMax()) return
  }
  await deleteExpiredMagicLinks(db, new Date(Date.now() - AUTH_RATE_WINDOW_MS))
  const token = generateSecret()
  await insertMagicLink(db, {
    accountId: account.id,
    tokenHash: hashSecret(token),
    pendingHash: input.pendingHash,
    ownerKeyHash: input.ownerKeyHash,
    requestIpHash: ipHash ?? undefined,
    expiresAt: new Date(Date.now() + MAGIC_LINK_TTL_MS),
  })
  await mailerFromEnv().send(
    magicLinkMail(account.email, magicLinkUrl(token, requestOrigin())),
  )
}

/**
 * Adopts the device keys that should belong to this account: the one that
 * asked for the link, the one opening it, and any device behind a paid order
 * with the same verified email.
 */
async function adoptOwnerKeys(
  db: Db,
  account: { id: string; email: string },
  ...hashes: Array<string | undefined>
): Promise<void> {
  const all = new Set(hashes.filter((hash): hash is string => Boolean(hash)))
  for (const hash of await listOrderDeviceHashesByEmail(db, account.email)) {
    all.add(hash)
  }
  for (const hash of all) {
    await upsertAccountDevice(db, account.id, hash)
  }
}

/** Consumes the emailed link and signs this browser in. */
export async function verifySignIn(input: {
  token: string
  ownerKeyHash?: string
}): Promise<SignInResult> {
  const db = getDb()
  const row = await findMagicLinkByTokenHash(db, hashSecret(input.token))
  if (!row) return { ok: false, reason: 'invalid' }
  const account = await findAccountById(db, row.accountId)
  if (!account) return { ok: false, reason: 'invalid' }
  if (row.usedAt) {
    const existing = await currentAccount()
    if (existing?.accountId === account.id) {
      return { ok: true, email: account.email }
    }
    return { ok: false, reason: 'used' }
  }
  if (row.expiresAt.getTime() <= Date.now()) {
    return { ok: false, reason: 'expired' }
  }
  if (!(await confirmMagicLink(db, row.id))) {
    const existing = await currentAccount()
    if (existing?.accountId === account.id) {
      return { ok: true, email: account.email }
    }
    return { ok: false, reason: 'used' }
  }
  await adoptOwnerKeys(
    db,
    account,
    row.ownerKeyHash ?? undefined,
    input.ownerKeyHash,
  )
  const existing = await currentAccount()
  if (existing?.accountId !== account.id) await createSession(account.id)
  return { ok: true, email: account.email }
}

/**
 * The tab that asked for the link polls with its pending secret; once the
 * link was opened anywhere it gets its own session too, exactly once.
 */
export async function completePendingSignIn(input: {
  pendingHash: string
  ownerKeyHash?: string
}): Promise<{ email: string } | null> {
  const db = getDb()
  const row = await findPendingMagicLink(db, input.pendingHash)
  if (!row || !row.usedAt) {
    const existing = await currentAccount()
    return existing ? { email: existing.email } : null
  }
  if (!(await claimMagicLink(db, row.id))) {
    const existing = await currentAccount()
    return existing ? { email: existing.email } : null
  }
  const account = await findAccountById(db, row.accountId)
  if (!account) return null
  if (input.ownerKeyHash) {
    await upsertAccountDevice(db, account.id, input.ownerKeyHash)
  }
  const existing = await currentAccount()
  if (existing?.accountId !== account.id) await createSession(account.id)
  return { email: account.email }
}
