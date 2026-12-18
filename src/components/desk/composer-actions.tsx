import type { RefObject } from 'react'
import { LoaderCircle, Send, Trash2 } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import { Bin } from '@/components/studio/bin'

export type ComposerActionsProps = {
  binRef: RefObject<HTMLDivElement | null>
  binHits: number
  canSend: boolean
  canToss: boolean
  isSending: boolean
  tossing: boolean
  sendError: string | null
  /** Set when the note carries paid extras: the seal button names the total. */
  priceLabel?: string | null
  onSend: () => void
  onToss: () => void
}

/** Seal & send + Toss controls, helper copy, error line and the bin. */
export function ComposerActions({
  binRef,
  binHits,
  canSend,
  canToss,
  isSending,
  tossing,
  sendError,
  priceLabel = null,
  onSend,
  onToss,
}: ComposerActionsProps) {
  return (
    <div className="mt-8 flex flex-wrap items-end justify-between gap-5">
      <div className="min-w-0 max-w-sm flex-1">
        <div className="flex flex-wrap gap-3">
          <ArcadeButton
            type="button"
            variant="primary"
            size="lg"
            className="min-w-[172px]"
            onClick={onSend}
            disabled={!canSend || isSending || tossing}
          >
            {isSending ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <Send aria-hidden="true" />
            )}
            {isSending
              ? 'Sealing…'
              : priceLabel
                ? `Seal & send · ${priceLabel}`
                : 'Seal & send'}
          </ArcadeButton>
          <ArcadeButton
            type="button"
            variant="outline"
            size="lg"
            onClick={onToss}
            disabled={!canToss || tossing || isSending}
          >
            <Trash2 aria-hidden="true" />
            Toss sheet
          </ArcadeButton>
        </div>
        <p className="mt-4 text-sm font-medium leading-relaxed text-paper/85">
          No fields, no steps — write straight onto the paper. It saves itself.
        </p>
        {sendError ? (
          <p
            role="alert"
            className="mt-3 inline-block rounded-[10px] border-2 border-ink bg-paper px-3 py-2 text-sm font-semibold text-ink shadow-hard-xs"
          >
            {sendError}
          </p>
        ) : null}
      </div>
      <div ref={binRef} className="w-24 shrink-0 sm:w-28">
        <Bin hit={binHits} />
      </div>
    </div>
  )
}
