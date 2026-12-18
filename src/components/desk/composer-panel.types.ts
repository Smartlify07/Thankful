import type { ReactNode } from 'react'
import type { SheetDecor } from '@/hooks/use-sheet-decor'
import type { OccasionId } from '@/lib/occasions'

export type ComposerPanelProps = {
  recipientName: string
  senderName: string
  body: string
  occasion: OccasionId | null
  decor: SheetDecor
  onRecipientChange: (value: string) => void
  onSenderChange: (value: string) => void
  onBodyChange: (value: string) => void
  canSend: boolean
  canToss: boolean
  isSending: boolean
  sendError: string | null
  priceLabel?: string | null
  onSend: () => void
  onTossed: () => void
  /** Craft trays, box choice and payment status, rendered under the sheet. */
  options?: ReactNode
}
