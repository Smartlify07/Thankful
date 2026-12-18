import { cn } from '@/lib/utils'
import { getOccasion } from '@/lib/occasions'
import type { OccasionId } from '@/lib/occasions'

const TAG_CLASS: Record<OccasionId, string> = {
  birthday: 'bg-coral text-ink',
  wedding: 'bg-cobalt text-paper',
  graduation: 'bg-mint text-ink',
  newbaby: 'bg-sky text-ink',
}

/** "Birthday box" pill: one component wherever a kit is named. */
export function OccasionTag({ occasion }: { occasion: OccasionId | null | undefined }) {
  const kit = getOccasion(occasion ?? null)
  if (!kit) return null
  return (
    <span
      className={cn(
        'inline-flex h-7 items-center rounded-full border-2 border-ink px-3 font-sans text-xs font-semibold leading-none',
        TAG_CLASS[kit.id],
      )}
    >
      {kit.label} box
    </span>
  )
}
