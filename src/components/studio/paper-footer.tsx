import { PaperSignature } from '@/components/studio/paper-signature'
import { formatCharBudget, getCharBudget } from '@/lib/studio/char-budget'

export type PaperFooterProps = {
  bodyLength: number
  maxLength: number
  senderName: string
  onSenderChange: (value: string) => void
}

/** Character budget (only when close) and the handwritten signature line. */
export function PaperFooter({
  bodyLength,
  maxLength,
  senderName,
  onSenderChange,
}: PaperFooterProps) {
  const budget = getCharBudget(bodyLength, maxLength)
  return (
    <div className="mt-5 flex items-end justify-between gap-4">
      {budget.visible ? (
        <p
          aria-live="polite"
          className="pb-1.5 font-sans text-xs font-medium text-muted-foreground"
        >
          {formatCharBudget(budget)}
        </p>
      ) : (
        <span aria-hidden="true" />
      )}
      <PaperSignature value={senderName} onChange={onSenderChange} />
    </div>
  )
}
