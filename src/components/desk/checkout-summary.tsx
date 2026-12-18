import { DialogDescription, DialogTitle } from '@/components/ui/dialog'

export type CheckoutSummaryProps = {
  items: ReadonlyArray<{ label: string; amount: string }>
  totalLabel: string
}

/** Butter header naming the total and each paid extra on this note. */
export function CheckoutSummary({ items, totalLabel }: CheckoutSummaryProps) {
  return (
    <div className="border-b-2 border-ink bg-butter px-6 py-5">
      <DialogTitle className="font-display text-2xl leading-tight font-extrabold tracking-[-0.03em] text-ink">
        Pay {totalLabel} to seal this note
      </DialogTitle>
      <ul
        aria-label="What you are paying for"
        className="mt-3 space-y-1 border-t-2 border-dashed border-ink/25 pt-2.5 font-sans text-sm font-semibold text-ink"
      >
        {items.map((item) => (
          <li
            key={item.label}
            className="flex items-baseline justify-between gap-3"
          >
            <span>{item.label}</span>
            <span className="font-mono text-xs font-medium tracking-[0.08em]">
              {item.amount}
            </span>
          </li>
        ))}
      </ul>
      <DialogDescription className="mt-3 font-sans text-sm leading-relaxed font-medium text-ink/80">
        Paystack takes it from here — card, bank transfer or USSD. Your note and
        its extras are saved on this device and will be waiting when you get
        back.
      </DialogDescription>
    </div>
  )
}
