import {
  and,
  count,
  desc,
  eq,
  gt,
  inArray,
  isNotNull,
  isNull,
  lt,
  sql,
} from 'drizzle-orm'
import {
  accountDevices,
  accounts,
  magicLinks,
  orders,
  sessions,
} from '@/db/schema'
import type { Account, MagicLink } from '@/db/schema'
import type { getDb } from '@/server/db'

export type Db = ReturnType<typeof getDb>

export async function findOrCreateAccountByEmail(
  db: Db,
  email: string,
): Promise<Account> {
  const inserted = await db
    .insert(accounts)
    .values({ email })
    .onConflictDoNothing({ target: accounts.email })
    .returning()
  const row = inserted.at(0)
  if (row) return row
  const rows = await db
    .select()
    .from(accounts)
    .where(eq(accounts.email, email))
    .limit(1)
  const existing = rows.at(0)
  if (!existing) throw new Error('Account could not be created')
  return existing
}

export async function findAccountByEmail(
  db: Db,
  email: string,
): Promise<Account | null> {
  const rows = await db
    .select()
    .from(accounts)
    .where(eq(accounts.email, email))
    .limit(1)
  return rows.at(0) ?? null
}

export async function findAccountById(
  db: Db,
  id: string,
): Promise<Account | null> {
  const rows = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, id))
    .limit(1)
  return rows.at(0) ?? null
}

/** Old links are useless; drop them before inserting a fresh one. */
export async function deleteExpiredMagicLinks(
  db: Db,
  before: Date,
): Promise<void> {
  await db.delete(magicLinks).where(lt(magicLinks.expiresAt, before))
}

export async function insertMagicLink(
  db: Db,
  values: {
    accountId: string
    tokenHash: string
    pendingHash: string
    ownerKeyHash?: string
    requestIpHash?: string
    expiresAt: Date
  },
): Promise<MagicLink> {
  const [row] = await db.insert(magicLinks).values(values).returning()
  return row
}

export async function findMagicLinkByTokenHash(
  db: Db,
  tokenHash: string,
): Promise<MagicLink | null> {
  const rows = await db
    .select()
    .from(magicLinks)
    .where(eq(magicLinks.tokenHash, tokenHash))
    .limit(1)
  return rows.at(0) ?? null
}

/**
 * The newest unclaimed link the requesting tab is polling for. An already
 * opened link wins over unopened ones, so a resend cannot strand the first.
 */
export async function findPendingMagicLink(
  db: Db,
  pendingHash: string,
): Promise<MagicLink | null> {
  const rows = await db
    .select()
    .from(magicLinks)
    .where(
      and(
        eq(magicLinks.pendingHash, pendingHash),
        isNull(magicLinks.claimedAt),
      ),
    )
    .orderBy(
      sql`${magicLinks.usedAt} DESC NULLS LAST`,
      desc(magicLinks.createdAt),
    )
    .limit(1)
  return rows.at(0) ?? null
}

/** Marks a link used and confirmed. False when it was already used. */
export async function confirmMagicLink(db: Db, id: string): Promise<boolean> {
  const rows = await db
    .update(magicLinks)
    .set({ usedAt: new Date(), confirmedAt: new Date() })
    .where(and(eq(magicLinks.id, id), isNull(magicLinks.usedAt)))
    .returning({ id: magicLinks.id })
  return rows.length > 0
}

/** Hands a confirmed link to the polling tab exactly once. */
export async function claimMagicLink(db: Db, id: string): Promise<boolean> {
  const rows = await db
    .update(magicLinks)
    .set({ claimedAt: new Date() })
    .where(
      and(
        eq(magicLinks.id, id),
        isNull(magicLinks.claimedAt),
        // Only a confirmed link can be claimed.
        isNotNull(magicLinks.usedAt),
      ),
    )
    .returning({ id: magicLinks.id })
  return rows.length > 0
}

export async function countMagicLinksSinceForAccount(
  db: Db,
  accountId: string,
  since: Date,
): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(magicLinks)
    .where(
      and(eq(magicLinks.accountId, accountId), gt(magicLinks.createdAt, since)),
    )
  return Number(rows.at(0)?.value ?? 0)
}

export async function countMagicLinksSinceForIp(
  db: Db,
  ipHash: string,
  since: Date,
): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(magicLinks)
    .where(
      and(
        eq(magicLinks.requestIpHash, ipHash),
        gt(magicLinks.createdAt, since),
      ),
    )
  return Number(rows.at(0)?.value ?? 0)
}

export async function insertSession(
  db: Db,
  values: { accountId: string; tokenHash: string; expiresAt: Date },
): Promise<void> {
  await db.insert(sessions).values(values)
}

export async function findSessionByTokenHash(
  db: Db,
  tokenHash: string,
): Promise<{
  id: string
  accountId: string
  email: string
  expiresAt: Date
} | null> {
  const rows = await db
    .select({
      id: sessions.id,
      accountId: sessions.accountId,
      email: accounts.email,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(accounts, eq(accounts.id, sessions.accountId))
    .where(eq(sessions.tokenHash, tokenHash))
    .limit(1)
  return rows.at(0) ?? null
}

export async function touchSession(
  db: Db,
  id: string,
  expiresAt: Date,
): Promise<void> {
  await db
    .update(sessions)
    .set({ lastSeenAt: new Date(), expiresAt })
    .where(eq(sessions.id, id))
}

export async function deleteSessionByTokenHash(
  db: Db,
  tokenHash: string,
): Promise<void> {
  await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash))
}

export async function deleteAccountById(db: Db, id: string): Promise<void> {
  await db.delete(accounts).where(eq(accounts.id, id))
}

/** Adds a device key to an account. A key belongs to one account at a time. */
export async function upsertAccountDevice(
  db: Db,
  accountId: string,
  ownerKeyHash: string,
): Promise<void> {
  await db
    .insert(accountDevices)
    .values({ accountId, ownerKeyHash })
    .onConflictDoUpdate({
      target: accountDevices.ownerKeyHash,
      set: { accountId },
    })
}

export async function listAccountDeviceHashes(
  db: Db,
  accountId: string,
): Promise<string[]> {
  const rows = await db
    .select({ hash: accountDevices.ownerKeyHash })
    .from(accountDevices)
    .where(eq(accountDevices.accountId, accountId))
  return rows.map((row) => row.hash)
}

/** Device keys behind paid orders placed with this email. */
export async function listOrderDeviceHashesByEmail(
  db: Db,
  email: string,
): Promise<string[]> {
  const rows = await db
    .selectDistinct({ hash: orders.ownerKeyHash })
    .from(orders)
    .where(
      and(
        // Emails are typed freely at checkout; the magic link proved the
        // canonical lowercase form.
        sql`lower(${orders.email}) = ${email}`,
        inArray(orders.status, ['paid', 'consumed']),
      ),
    )
  return rows.map((row) => row.hash)
}
