import { getDb } from '@/server/db'
import {
  deleteAccountById,
  deleteSessionByTokenHash,
  findSessionByTokenHash,
  listAccountDeviceHashes,
  insertSession,
  touchSession,
} from '@/server/repositories/accounts'
import {
  clearSessionCookie,
  readSessionToken,
  SESSION_TTL_MS,
  writeSessionCookie,
} from './cookies'
import { generateSecret, hashSecret } from './secrets'

export type CurrentAccount = { accountId: string; email: string }

/** Slide the expiry once the session is within a day of aging out. */
const SLIDE_THRESHOLD_MS = SESSION_TTL_MS - 24 * 60 * 60 * 1000

/** The signed-in account for this request, sliding the session when needed. */
export async function currentAccount(): Promise<CurrentAccount | null> {
  const token = readSessionToken()
  if (!token) return null
  const db = getDb()
  const row = await findSessionByTokenHash(db, hashSecret(token))
  if (!row || row.expiresAt.getTime() <= Date.now()) return null
  if (row.expiresAt.getTime() - Date.now() < SLIDE_THRESHOLD_MS) {
    await touchSession(db, row.id, new Date(Date.now() + SESSION_TTL_MS))
    writeSessionCookie(token)
  }
  return { accountId: row.accountId, email: row.email }
}

/** Starts a session for this browser and sets its cookie. */
export async function createSession(accountId: string): Promise<void> {
  const token = generateSecret()
  await insertSession(getDb(), {
    accountId,
    tokenHash: hashSecret(token),
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  })
  writeSessionCookie(token)
}

/**
 * Owner hashes this request may see: the device's own key, plus every device
 * the account has adopted. Without a session it is just the device key.
 */
export async function ownerHashesForRequest(
  deviceHash: string,
): Promise<string[]> {
  const account = await currentAccount()
  if (!account) return [deviceHash]
  const hashes = await listAccountDeviceHashes(getDb(), account.accountId)
  return [deviceHash, ...hashes.filter((hash) => hash !== deviceHash)]
}

export async function signOut(): Promise<void> {
  const token = readSessionToken()
  if (token) await deleteSessionByTokenHash(getDb(), hashSecret(token))
  clearSessionCookie()
}

export async function deleteAccount(): Promise<boolean> {
  const account = await currentAccount()
  if (!account) return false
  await deleteAccountById(getDb(), account.accountId)
  clearSessionCookie()
  return true
}
