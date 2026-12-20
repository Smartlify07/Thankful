import { createServerFn } from '@tanstack/react-start'
import {
  magicLinkPollInputSchema,
  magicLinkRequestInputSchema,
  magicLinkVerifyInputSchema,
} from '@/lib/contracts'
import type { SessionView } from '@/lib/contracts'
import { hashOwnerKey } from '@/lib/owner-key'
import { hashSecret } from '@/server/auth/secrets'
import { currentAccount, deleteAccount, signOut } from '@/server/auth/session'
import {
  completePendingSignIn,
  requestSignIn,
  verifySignIn,
} from '@/server/auth/sign-in'

/** Sends a sign-in link. The answer never reveals whether the email exists. */
export const requestMagicLink = createServerFn({ method: 'POST' })
  .validator(magicLinkRequestInputSchema)
  .handler(async ({ data }): Promise<{ ok: true }> => {
    await requestSignIn({
      email: data.email,
      pendingHash: hashSecret(data.pendingSecret),
      ownerKeyHash: await hashOwnerKey(data.ownerKey),
    })
    return { ok: true }
  })

/** Consumes the emailed link in whatever browser opened it. */
export const verifyMagicLink = createServerFn({ method: 'POST' })
  .validator(magicLinkVerifyInputSchema)
  .handler(async ({ data }): Promise<{ ok: boolean; email?: string }> => {
    const result = await verifySignIn({
      token: data.token,
      ...(data.ownerKey
        ? { ownerKeyHash: await hashOwnerKey(data.ownerKey) }
        : {}),
    })
    return result.ok ? { ok: true, email: result.email } : { ok: false }
  })

/** The requesting tab completes its sign-in once the link was opened. */
export const pollMagicLink = createServerFn({ method: 'POST' })
  .validator(magicLinkPollInputSchema)
  .handler(async ({ data }): Promise<SessionView | null> => {
    return completePendingSignIn({
      pendingHash: hashSecret(data.pendingSecret),
      ...(data.ownerKey
        ? { ownerKeyHash: await hashOwnerKey(data.ownerKey) }
        : {}),
    })
  })

export const getSession = createServerFn({ method: 'GET' }).handler(
  async (): Promise<SessionView | null> => {
    const account = await currentAccount()
    return account ? { email: account.email } : null
  },
)

export const signOutSession = createServerFn({ method: 'POST' }).handler(
  async (): Promise<{ ok: true }> => {
    await signOut()
    return { ok: true }
  },
)

export const deleteMyAccount = createServerFn({ method: 'POST' }).handler(
  async (): Promise<{ ok: boolean }> => ({ ok: await deleteAccount() }),
)
