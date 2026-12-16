import { InlineTextField } from '@/components/studio/inline-text-field'

export type PaperSignatureProps = {
  value: string
  onChange: (value: string) => void
}

/** Handwritten "— Name" signature line at the foot of the sheet. */
export function PaperSignature({ value, onChange }: PaperSignatureProps) {
  return (
    <div className="flex items-baseline justify-end font-hand text-[1.65rem] font-semibold leading-none text-coral">
      <span aria-hidden="true">—&nbsp;</span>
      <InlineTextField
        value={value}
        onChange={onChange}
        ariaLabel="Your name"
        placeholder="your name"
        maxLength={60}
        className="font-hand text-[1.65rem] font-semibold leading-none text-coral caret-cobalt placeholder:text-coral/45"
      />
    </div>
  )
}
