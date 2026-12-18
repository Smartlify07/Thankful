import { useCallback, useEffect, useState } from 'react'
import { clearActiveDraft, readActiveDraft } from '@/lib/active-draft'
import { browserStorage } from '@/lib/checkout-state'
import type { Draft } from '@/lib/draft-schema'
import {
  deleteDraft,
  isDraftsAvailable,
  listDrafts,
  putDraft,
  sortDraftsNewestFirst,
} from '@/lib/drafts'

export interface UseDraftsResult {
  drafts: Draft[]
  ready: boolean
  saveDraft: (draft: Draft) => Promise<Draft | null>
  removeDraft: (id: string) => Promise<void>
  refresh: () => Promise<void>
}

export function useDrafts(): UseDraftsResult {
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [ready, setReady] = useState(false)

  const refresh = useCallback(async () => {
    if (!isDraftsAvailable()) {
      setReady(true)
      return
    }
    try {
      setDrafts(await listDrafts())
    } catch {
      // Keep whatever is already on screen; the shelf can retry later.
    } finally {
      setReady(true)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const saveDraft = useCallback(async (draft: Draft) => {
    if (!isDraftsAvailable()) return null
    try {
      const saved = await putDraft(draft)
      setDrafts((current) =>
        sortDraftsNewestFirst([
          saved,
          ...current.filter((item) => item.id !== saved.id),
        ]),
      )
      return saved
    } catch {
      return null
    }
  }, [])

  const removeDraft = useCallback(async (id: string) => {
    if (!isDraftsAvailable()) return
    try {
      await deleteDraft(id)
      const storage = browserStorage()
      if (readActiveDraft(storage)?.id === id) clearActiveDraft(storage)
      setDrafts((current) => current.filter((item) => item.id !== id))
    } catch {
      // Leave the draft in place so it can be retried.
    }
  }, [])

  return { drafts, ready, saveDraft, removeDraft, refresh }
}
