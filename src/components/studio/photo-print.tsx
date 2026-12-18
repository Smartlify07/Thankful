import { cn } from '@/lib/utils'

export type PhotoPrintProps = {
  dataUrl: string
  aspect: number
  selected?: boolean
}

/** Taped snapshot print: cream paper border, butter washi tape, ink outline. */
export function PhotoPrint({
  dataUrl,
  aspect,
  selected = false,
}: PhotoPrintProps) {
  return (
    <span
      className={cn(
        'relative block border-2 border-ink bg-paper p-1 pb-2.5 shadow-hard-sm',
        selected && 'outline-2 outline-offset-2 outline-dashed outline-cobalt',
      )}
    >
      <span
        aria-hidden="true"
        className="absolute -top-2 -left-2 z-10 h-4 w-2/5 -rotate-[24deg] rounded-[2px] border border-ink bg-butter shadow-[1px_1px_0_0_var(--ink)]"
      />
      <img
        src={dataUrl}
        alt=""
        draggable={false}
        style={{ aspectRatio: aspect }}
        className="pointer-events-none block w-full border-[1.5px] border-ink object-cover select-none"
      />
    </span>
  )
}
