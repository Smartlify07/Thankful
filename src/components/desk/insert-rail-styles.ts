/** Shared look for the insert rail, its popovers and the stamp/photo tiles. */
export const RAIL_TRIGGER = [
  'relative grid size-10 place-items-center rounded-[9px] border-2 border-ink bg-paper text-ink shadow-hard-xs',
  'transition-[translate,box-shadow,background-color] duration-150 ease-out',
  'hover:-translate-x-px hover:-translate-y-px hover:bg-muted',
  'focus-visible:ring-3 focus-visible:ring-cobalt/70 focus-visible:outline-none',
  'active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_0_var(--ink)]',
  'disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none',
  '[&_svg]:size-5',
].join(' ')

export const RAIL_BADGE =
  'absolute -top-1.5 -right-1.5 grid min-w-4 place-items-center rounded-full border-2 border-ink bg-butter px-1 font-mono text-[9px] leading-4 font-semibold text-ink'

export const RAIL_CAPTION =
  'mb-1.5 font-sans text-xs font-semibold text-muted-foreground'

export const RAIL_PRICE =
  'font-mono text-[10px] font-medium tracking-[0.14em] uppercase'

export const RAIL_POPOVER =
  'w-[min(21rem,calc(100vw-2rem))] gap-0 rounded-[12px] border-2 border-ink bg-paper p-3 text-ink shadow-hard-sm ring-0'

export const RAIL_TILE = [
  'grid size-11 place-items-center rounded-[10px] border-2 border-ink bg-paper text-ink shadow-hard-xs',
  'transition-[translate,box-shadow,background-color] duration-150 ease-out',
  'hover:-translate-x-px hover:-translate-y-px',
  'focus-visible:ring-3 focus-visible:ring-cobalt/70 focus-visible:outline-none',
  'active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_0_var(--ink)]',
  'disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none',
].join(' ')
