import { CreditCard, LoaderCircle } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

const SHEET_CLASS =
  'gap-0 overflow-y-auto rounded-[18px] border-2 border-ink bg-paper p-0 text-ink shadow-hard sm:max-w-md'

export type CheckoutSheetProps = {
  occasionLabel: string
  email: string
  onEmailChange: (value: string) => void
  onPay: () => void
  onClose: () => void
  busy: boolean
  error: string | null
}

/** The one place a sender gives an email: paying ₦500 for an occasion box. */
export function CheckoutSheet({
  occasionLabel,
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
        <div className="border-b-2 border-ink bg-butter px-6 py-5">
          <DialogTitle className="font-display text-2xl font-extrabold leading-tight tracking-[-0.03em] text-ink">
            Pay ₦500 for the {occasionLabel} box
          </DialogTitle>
          <DialogDescription className="mt-1 font-sans text-sm font-medium leading-relaxed text-ink/80">
            Paystack takes it from here — card, bank transfer or USSD. Your note
            is saved on this device and will be waiting when you get back.
          </DialogDescription>
        </div>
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
          <ArcadeButton variant="primary" className="w-full" onClick={onPay} disabled={busy}>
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
          <ArcadeButton variant="outline" className="w-full" onClick={onClose} disabled={busy}>
            Not now
          </ArcadeButton>
        </div>
      </DialogContent>
    </Dialog>
  )
}
