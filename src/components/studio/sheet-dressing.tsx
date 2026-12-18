import { Sticker } from '@/components/studio/sticker'
import type { StickerColor } from '@/components/studio/stickers'
import { getOccasion } from '@/lib/occasions'
import type { OccasionId } from '@/lib/occasions'

const SPOTS = [
  'absolute -right-5 -top-6',
  'absolute -left-6 bottom-14',
  'absolute -right-7 top-[38%]',
]
const ROTATION = [12, -10, 8]
const COLORS: Record<OccasionId, ReadonlyArray<StickerColor>> = {
  birthday: ['coral', 'sky', 'butter'],
  wedding: ['paper', 'sky', 'mint'],
  graduation: ['mint', 'butter', 'sky'],
  newbaby: ['sky', 'butter', 'coral'],
}

/** Kit stickers tucked around the composer sheet while an occasion box is picked. */
export function SheetDressing({ occasion }: { occasion: OccasionId | null }) {
  const kit = getOccasion(occasion)
  if (!kit) return null
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
      {kit.dressing.map((name, index) => (
        <span key={name} className={SPOTS[index]}>
          <Sticker
            name={name}
            color={COLORS[kit.id][index]}
            size={46}
            rotation={ROTATION[index]}
          />
        </span>
      ))}
    </span>
  )
}
