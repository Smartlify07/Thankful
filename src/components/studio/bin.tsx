import { useEffect, useRef } from 'react'
import { motion, useAnimationControls, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

export type BinProps = {
  /** Toggle the boolean or bump the number to play a 300ms wobble. */
  hit?: boolean | number
  className?: string
}

/** Cute arcade recycling bin, pure SVG. Wobbles for 300ms when `hit` changes. */
export function Bin({ hit = false, className }: BinProps) {
  const reduceMotion = useReducedMotion()
  const controls = useAnimationControls()
  const mounted = useRef(false)

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    if (reduceMotion) return
    void controls.start({
      rotate: [0, -8, 6, -3, 1, 0],
      y: [0, -5, 2, -1, 0, 0],
      transition: { duration: 0.3, ease: 'easeOut' },
    })
  }, [hit, reduceMotion, controls])

  return (
    <div className={cn('relative inline-block w-[120px]', className)}>
      <motion.svg
        viewBox="0 0 120 124"
        width={120}
        height={124}
        role="img"
        aria-label="Recycling bin"
        animate={controls}
        className="block h-auto w-full"
        style={{
          transformOrigin: '50% 88%',
          filter: 'drop-shadow(4px 4px 0 var(--ink))',
          overflow: 'visible',
        }}
      >
        <ellipse cx="60" cy="28" rx="36" ry="8" fill="var(--ink)" />
        <path
          d="M24 40 H96 L87 108 Q86 116 78 116 H42 Q34 116 33 108 Z"
          fill="var(--mint)"
          stroke="var(--ink)"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M32 100 H88 L87 108 Q86 116 78 116 H42 Q34 116 33 108 Z"
          fill="var(--cobalt)"
          stroke="var(--ink)"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <rect
          x="16"
          y="28"
          width="88"
          height="16"
          rx="8"
          fill="var(--butter)"
          stroke="var(--ink)"
          strokeWidth="3.5"
        />
        <circle cx="49" cy="60" r="3.2" fill="var(--ink)" />
        <circle cx="71" cy="60" r="3.2" fill="var(--ink)" />
        <circle cx="39" cy="69" r="4" fill="var(--coral)" />
        <circle cx="81" cy="69" r="4" fill="var(--coral)" />
        <path
          d="M51 70 Q60 78 69 70"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </motion.svg>
    </div>
  )
}
