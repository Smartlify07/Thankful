import type { RefObject } from 'react'
import type { CrumplePlan } from '@/lib/studio/crumple-plan'

export type CrumpleArtProps = {
  plan: CrumplePlan
  sheetRef: RefObject<SVGSVGElement | null>
  ballRef: RefObject<SVGSVGElement | null>
  clipId: string
}

function rulingYs(height: number): number[] {
  const ys: number[] = []
  for (let y = 44; y < height - 8; y += 32) ys.push(y)
  return ys
}

/** The two overlapping SVG shapes: wobbly ruled sheet and crumpled ball. */
export function CrumpleArt({ plan, sheetRef, ballRef, clipId }: CrumpleArtProps) {
  const viewBox = `0 0 ${plan.width} ${plan.height}`
  return (
    <>
      <svg
        ref={sheetRef}
        viewBox={viewBox}
        className="absolute inset-0 h-full w-full overflow-visible"
        style={{ opacity: 1, filter: 'drop-shadow(4px 4px 0 var(--ink))' }}
      >
        <defs>
          <clipPath id={clipId}>
            <polygon points={plan.sheetPoints} />
          </clipPath>
        </defs>
        <polygon points={plan.sheetPoints} fill="var(--paper)" />
        <g clipPath={`url(#${clipId})`}>
          {rulingYs(plan.height).map((y) => (
            <line
              key={y}
              x1="0"
              x2={plan.width}
              y1={y}
              y2={y}
              stroke="var(--cobalt)"
              strokeOpacity="0.2"
              strokeWidth="2"
            />
          ))}
          {plan.inkPaths.map((d) => (
            <path
              key={d}
              d={d}
              fill="none"
              stroke="var(--cobalt)"
              strokeOpacity="0.4"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          ))}
        </g>
        <polygon
          points={plan.sheetPoints}
          fill="none"
          stroke="var(--ink)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </svg>
      <svg
        ref={ballRef}
        viewBox={viewBox}
        className="absolute inset-0 h-full w-full overflow-visible"
        style={{ opacity: 0, filter: 'drop-shadow(3px 3px 0 var(--ink))' }}
      >
        <polygon
          points={plan.ballPoints}
          fill="var(--paper)"
          stroke="var(--ink)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {plan.creasePaths.map((d) => (
          <path
            key={d}
            d={d}
            fill="none"
            stroke="var(--ink)"
            strokeOpacity="0.5"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        ))}
      </svg>
    </>
  )
}
