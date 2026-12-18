import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import type { GiftDesign } from '@/lib/contracts'
import type { Draft } from '@/lib/draft-schema'
import { cloneDraft, createEmptyDraft } from '@/lib/draft-schema'
import {
  clearActiveDraft,
  readActiveDraft,
  writeActiveDraft,
} from '@/lib/active-draft'
import { browserStorage } from '@/lib/checkout-state'
import type { OccasionId } from '@/lib/occasions'
import type { UseDraftsResult } from './use-drafts'

export type ComposerSaveState = 'idle' | 'saving' | 'saved'

const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect

export function draftHasContent(draft: Draft): boolean {
  return Boolean(
    draft.recipientName.trim() ||
    draft.senderName.trim() ||
    draft.body.trim() ||
    draft.design.stamps?.length ||
    draft.design.photos?.length,
  )
}

/** The active paper sheet: starts from the newest saved draft, autosaves edits. */
export function useComposer(drafts: UseDraftsResult) {
  const [draft, setDraft] = useState<Draft>(() => createEmptyDraft())
  const [saveState, setSaveState] = useState<ComposerSaveState>('idle')
  const [hydrated, setHydrated] = useState(false)
  const loadedRef = useRef(false)
  const hadContentRef = useRef(false)
  const { ready, drafts: savedDrafts, saveDraft } = drafts

  // Before first paint: put the cached sheet back so a reload (payment return,
  // refresh) never flashes an empty paper while IndexedDB opens.
  useIsomorphicLayoutEffect(() => {
    const cached = readActiveDraft(browserStorage())
    if (cached && draftHasContent(cached)) {
      setDraft((current) =>
        draftHasContent(current) ? current : cloneDraft(cached),
      )
    }
  }, [])

  // Keep the synchronous snapshot in step with every edit.
  useEffect(() => {
    if (draftHasContent(draft)) {
      hadContentRef.current = true
      writeActiveDraft(browserStorage(), draft)
    } else if (hadContentRef.current) {
      hadContentRef.current = false
      clearActiveDraft(browserStorage())
    }
  }, [draft])

  useEffect(() => {
    if (!ready || loadedRef.current) return
    loadedRef.current = true
    const newest = savedDrafts.at(0)
    if (newest && draftHasContent(newest)) {
      setDraft((current) => {
        if (!draftHasContent(current)) return cloneDraft(newest)
        if (
          current.id === newest.id &&
          !current.photoData &&
          newest.photoData
        ) {
          return { ...cloneDraft(current), photoData: { ...newest.photoData } }
        }
        return current
      })
    }
    setHydrated(true)
  }, [ready, savedDrafts])

  useEffect(() => {
    if (!ready) return
    if (!draftHasContent(draft)) {
      setSaveState('idle')
      return
    }
    setSaveState('saving')
    const timer = setTimeout(() => {
      void saveDraft(draft).then((saved) => {
        if (saved) setSaveState('saved')
      })
    }, 600)
    return () => clearTimeout(timer)
  }, [draft, ready, saveDraft])

  const update = useCallback(
    (field: 'recipientName' | 'senderName' | 'body', value: string) => {
      setDraft((previous) => ({ ...previous, [field]: value }))
    },
    [],
  )

  const updateDesign = useCallback(
    (change: (design: GiftDesign) => GiftDesign) => {
      setDraft((previous) => ({
        ...previous,
        design: change(previous.design),
      }))
    },
    [],
  )

  const updatePhotoData = useCallback(
    (change: (data: Record<string, string>) => Record<string, string>) => {
      setDraft((previous) => {
        const next = change(previous.photoData ?? {})
        const draftNext: Draft = { ...previous }
        if (Object.keys(next).length === 0) delete draftNext.photoData
        else draftNext.photoData = next
        return draftNext
      })
    },
    [],
  )

  const setOccasion = useCallback((occasion: OccasionId | null) => {
    setDraft((previous) => {
      const design: GiftDesign = { ...previous.design }
      if (occasion) design.occasion = occasion
      else delete design.occasion
      const next: Draft = { ...previous, design }
      if (!occasion) delete next.opensAt
      return next
    })
  }, [])

  const setOpensAt = useCallback((opensAt: string | undefined) => {
    setDraft((previous) => {
      const next: Draft = { ...previous }
      if (opensAt) next.opensAt = opensAt
      else delete next.opensAt
      return next
    })
  }, [])

  const replaceSheet = useCallback((next: Draft) => {
    setSaveState('idle')
    setDraft(cloneDraft(next))
  }, [])

  const resetSheet = useCallback(() => {
    clearActiveDraft(browserStorage())
    setSaveState('idle')
    setDraft(createEmptyDraft())
  }, [])

  return {
    draft,
    hydrated,
    saveState,
    update,
    updateDesign,
    updatePhotoData,
    setOccasion,
    setOpensAt,
    replaceSheet,
    resetSheet,
  }
}
