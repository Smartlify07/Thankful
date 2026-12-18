import type { StickerColor } from '@/components/studio/stickers'
import { formatNaira, OCCASIONS, PREMIUM_PRICE_NAIRA } from '@/lib/occasions'
import type { OccasionId } from '@/lib/occasions'
import { OccasionTrayItem } from './occasion-tray-item'

export type OccasionTrayProps = {
  value: OccasionId | null
  onChange: (id: OccasionId | null) => void
  disabled?: boolean
}

const TRAY_COLORS: Record<OccasionId, StickerColor> = {
  birthday: 'coral',
  wedding: 'paper',
  graduation: 'mint',
  newbaby: 'sky',
}

/** Sticker row that picks the box: Classic (free) or an occasion kit (₦500). */
export function OccasionTray({ value, onChange, disabled = false }: OccasionTrayProps) {
  const kit = OCCASIONS.find((item) => item.id === value)
  const caption = kit
    ? `${kit.label} box · ${formatNaira(PREMIUM_PRICE_NAIRA)}. ${kit.blurb}`
    : 'Classic box · free. A butter-yellow box with stickers.'

  return (
    <div>
      <div role="group" aria-label="Box for this note" className="flex flex-wrap gap-3">
        <OccasionTrayItem
          selected={value === null}
          label="Classic"
          icon="gift"
          color="butter"
          price="Free"
          disabled={disabled}
          onPick={() => onChange(null)}
        />
        {OCCASIONS.map((item) => (
          <OccasionTrayItem
            key={item.id}
            selected={value === item.id}
            label={item.label}
            icon={item.icon}
            color={TRAY_COLORS[item.id]}
            price={formatNaira(PREMIUM_PRICE_NAIRA)}
            disabled={disabled}
            onPick={() => onChange(item.id)}
          />
        ))}
      </div>
      <p
        aria-live="polite"
        className="mt-3 font-sans text-sm font-medium leading-relaxed text-paper/85"
      >
        {caption}
      </p>
    </div>
  )
}
