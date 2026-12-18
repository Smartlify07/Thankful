import { InlineTextField } from '@/components/studio/inline-text-field'

export type PaperSalutationProps = {
  recipientName: string
  onRecipientChange: (value: string) => void
}

/** "To [Name]," in bold cobalt display type on the paper. */
export function PaperSalutation({
  recipientName,
  onRecipientChange,
}: PaperSalutationProps) {
  return (
    <div className="paper-salutation">
      <span aria-hidden="true">To&nbsp;</span>
      <InlineTextField
        value={recipientName}
        onChange={onRecipientChange}
        ariaLabel="Recipient name"
        placeholder="Name"
        maxLength={80}
        className="paper-salutation-field"
      />
      <span aria-hidden="true">,</span>
    </div>
  )
}
