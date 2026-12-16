import { cn } from '@/lib/utils'

export type InlineTextFieldProps = {
  value: string
  onChange: (value: string) => void
  ariaLabel: string
  placeholder?: string
  maxLength?: number
  className?: string
}

/**
 * Borderless single-line textarea that grows with its content.
 * A hidden mirror span sets the width so the line flows inline with
 * surrounding words (e.g. "To [Name]," or "— [Signature]").
 */
export function InlineTextField({
  value,
  onChange,
  ariaLabel,
  placeholder,
  maxLength,
  className,
}: InlineTextFieldProps) {
  const shown = value.length > 0 ? value : (placeholder ?? '\u00a0')

  return (
    <span className="relative inline-block min-w-[3ch] max-w-full align-baseline">
      <span
        aria-hidden="true"
        className={cn('invisible block whitespace-pre', className)}
      >
        {shown}
      </span>
      <textarea
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        rows={1}
        wrap="off"
        spellCheck={false}
        autoComplete="off"
        className={cn(
          'absolute inset-0 h-full w-full resize-none overflow-hidden border-0 bg-transparent p-0 outline-none selection:bg-butter selection:text-ink',
          className,
        )}
      />
    </span>
  )
}
