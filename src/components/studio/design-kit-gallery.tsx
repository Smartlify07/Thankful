import { ArcadeButton } from '@/components/studio/arcade-button'
import { KitCard } from '@/components/studio/design-kit-card'
import { StatusPill } from '@/components/studio/status-pill'
import { Sticker } from '@/components/studio/sticker'
import type { StickerColor } from '@/components/studio/stickers'
import { STICKER_COLORS, STICKER_NAMES } from '@/components/studio/stickers'

const BUTTON_VARIANTS = [
  'primary',
  'secondary',
  'outline',
  'destructive',
  'ink',
] as const

const STICKER_TILTS = [-12, 8, -6, 10, -8, 12, -10, 7]

const COLOR_KEYS = Object.keys(STICKER_COLORS) as StickerColor[]

/** Buttons, status pills and the full die-cut sticker library. */
export function DesignKitGallery() {
  return (
    <div className="space-y-8">
      <KitCard
        title="Buttons"
        note="Cobalt leads. Every control keeps the hard ink shadow."
      >
        <div className="flex flex-wrap items-center gap-4">
          {BUTTON_VARIANTS.map((variant) => (
            <ArcadeButton key={variant} variant={variant}>
              {variant.charAt(0).toUpperCase() + variant.slice(1)}
            </ArcadeButton>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <ArcadeButton variant="primary" disabled>
            Disabled
          </ArcadeButton>
          <ArcadeButton variant="outline" size="sm">
            Small
          </ArcadeButton>
          <ArcadeButton variant="ink" size="lg">
            Large ink
          </ArcadeButton>
        </div>
      </KitCard>
      <KitCard
        title="Stickers"
        note="Die-cut ink outlines with a hard offset shadow."
      >
        <ul className="grid grid-cols-4 gap-4">
          {STICKER_NAMES.map((name, index) => (
            <li key={name} className="flex flex-col items-center gap-2">
              <Sticker
                name={name}
                size={56}
                rotation={STICKER_TILTS[index % STICKER_TILTS.length]}
              />
              <span className="font-sans text-xs font-medium capitalize text-muted-foreground">
                {name}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t-2 border-dashed border-ink/15 pt-4">
          {COLOR_KEYS.map((color, index) => (
            <Sticker
              key={color}
              name="smiley"
              color={color}
              size={36}
              rotation={STICKER_TILTS[(index + 3) % STICKER_TILTS.length]}
              title={color}
            />
          ))}
        </div>
      </KitCard>
      <KitCard title="Status pills" note="Draft, sealed and opened share one pill.">
        <div className="flex flex-wrap items-center gap-3">
          <StatusPill status="draft" />
          <StatusPill status="sealed" />
          <StatusPill status="opened" />
          <StatusPill status="draft" dot={false} />
        </div>
      </KitCard>
    </div>
  )
}
