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
    <div className="flex flex-wrap items-baseline font-display text-[1.55rem] leading-[1.3] font-extrabold tracking-[-0.035em] text-cobalt">
      <span aria-hidden="true">To&nbsp;</span>
      <InlineTextField
        value={recipientName}
        onChange={onRecipientChange}
        ariaLabel="Recipient name"
        placeholder="Name"
        maxLength={80}
        className="font-display font-extrabold tracking-[-0.035em] text-cobalt caret-cobalt placeholder:text-cobalt/40"
      />
      <span aria-hidden="true">,</span>
    </div>
  )
}
