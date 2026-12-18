import { Sticker } from '@/components/studio/sticker'
import type { StickerColor, StickerName } from '@/components/studio/stickers'
import { cn } from '@/lib/utils'

export type OccasionTrayItemProps = {
  selected: boolean
  label: string
  icon: StickerName
  color: StickerColor
  price: string
  disabled?: boolean
  onPick: () => void
}

const TILE =
  'flex w-[84px] flex-col items-center gap-1.5 rounded-[12px] border-2 border-ink bg-paper px-2 pb-2 pt-2.5 text-ink shadow-hard-sm transition-[translate,box-shadow,background-color] duration-150 ease-out hover:-translate-x-px hover:-translate-y-px hover:shadow-hard focus-visible:ring-3 focus-visible:ring-cobalt/70 active:translate-x-[2px]! active:translate-y-[2px]! active:shadow-[2px_2px_0_0_var(--ink)]! disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none'

/** One die-cut sticker button in the box tray. */
export function OccasionTrayItem({
  selected,
  label,
  icon,
  color,
  price,
  disabled = false,
  onPick,
}: OccasionTrayItemProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${label} box, ${price}`}
      disabled={disabled}
      onClick={onPick}
      className={cn(TILE, selected && 'bg-butter')}
    >
      <Sticker name={icon} color={color} size={40} rotation={selected ? 0 : -8} />
      <span className="font-sans text-sm font-semibold leading-none">{label}</span>
      <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {price}
      </span>
    </button>
  )
}
