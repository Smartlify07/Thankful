import type { ReactNode } from 'react'

export type PaperSheetProps = {
  recipientName: string
  senderName: string
  body: string
  onRecipientChange: (value: string) => void
  onSenderChange: (value: string) => void
  onBodyChange: (value: string) => void
  maxLength?: number
  className?: string
  bodyPlaceholder?: string
  tapeClassName?: string
  dressing?: ReactNode
  /** Stamps and photos layered on the paper (marked with `data-decor-ui`). */
  overlay?: ReactNode
  armed?: boolean
  onPaperPointClick?: (point: { x: number; y: number }) => void
  onEmptyPaperClick?: () => void
}
