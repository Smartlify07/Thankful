import { CreditCard, LoaderCircle } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { CheckoutSummary } from './checkout-summary'

const SHEET_CLASS =
  'gap-0 overflow-y-auto rounded-[18px] border-2 border-ink bg-paper p-0 text-ink shadow-hard sm:max-w-md'

export type CheckoutSheetProps = {
  items: ReadonlyArray<{ label: string; amount: string }>
  totalLabel: string
  email: string
  onEmailChange: (value: string) => void
  onPay: () => void
  onClose: () => void
  busy: boolean
  error: string | null
}

/** The one place a sender gives an email: paying for a note's paid extras. */
export function CheckoutSheet({
  items,
  totalLabel,
  email,
  onEmailChange,
  onPay,
  onClose,
  busy,
  error,
}: CheckoutSheetProps) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <DialogContent showCloseButton={false} className={SHEET_CLASS}>
        <CheckoutSummary items={items} totalLabel={totalLabel} />
        <div className="space-y-4 px-6 py-5">
          <div>
            <label
              htmlFor="checkout-email"
              className="mb-1.5 block font-sans text-xs font-semibold text-muted-foreground"
            >
              Email for your receipt
            </label>
            <Input
              id="checkout-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => onEmailChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  onPay()
                }
              }}
            />
          </div>
          <ArcadeButton
            variant="primary"
            className="w-full"
            onClick={onPay}
            disabled={busy}
          >
            {busy ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <CreditCard aria-hidden="true" />
            )}
            Continue to payment
          </ArcadeButton>
          {error ? (
            <p
              role="alert"
              className="rounded-[8px] border-2 border-coral px-2.5 py-1.5 font-sans text-sm font-semibold text-ink"
            >
              {error}
            </p>
          ) : null}
          <ArcadeButton
            variant="outline"
            className="w-full"
            onClick={onClose}
            disabled={busy}
          >
            Not now
          </ArcadeButton>
        </div>
      </DialogContent>
    </Dialog>
  )
}
