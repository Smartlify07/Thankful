import { DeskStage } from '@/components/studio/desk-stage'
import { DesignKitComposer } from '@/components/studio/design-kit-composer'
import { DesignKitGallery } from '@/components/studio/design-kit-gallery'
import { StatusPill } from '@/components/studio/status-pill'

/** Dev-only preview of the Paper Arcade studio kit, shown on the desk. */
export function DesignKitPage() {
  return (
    <DeskStage decorated>
      <header className="mb-10 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-paper/75">
            Thankful · dev preview
          </p>
          <h1 className="mt-2 font-display text-4xl font-extrabold tracking-[-0.045em] text-paper sm:text-5xl">
            Paper Arcade kit
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill status="draft" />
          <StatusPill status="sealed" />
          <StatusPill status="opened" />
        </div>
      </header>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12">
        <DesignKitComposer />
        <DesignKitGallery />
      </div>
    </DeskStage>
  )
}
