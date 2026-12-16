import { useCallback, useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { createPortal } from 'react-dom'
import { CrumpleRun } from '@/components/studio/crumple-run'
import type { CrumplePlan } from '@/lib/studio/crumple-plan'
import { buildCrumplePlan } from '@/lib/studio/crumple-plan'
import { prefersReducedMotion } from '@/lib/studio/motion'

export type CrumpleSheetProps = {
  active: boolean
  sourceRef: RefObject<HTMLElement | null>
  targetRef: RefObject<HTMLElement | null>
  onDone: () => void
}

/**
 * Presentational delete animation: a paper-coloured polygon crumples from the
 * source rect into a ball and drops into the bin, then calls onDone().
 * Reduced motion fades the sheet out over ~150ms instead.
 */
export function CrumpleSheet({
  active,
  sourceRef,
  targetRef,
  onDone,
}: CrumpleSheetProps) {
  const [plan, setPlan] = useState<CrumplePlan | null>(null)
  const onDoneRef = useRef(onDone)
  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])
  const finish = useCallback(() => onDoneRef.current(), [])

  useEffect(() => {
    if (!active) {
      setPlan(null)
      return
    }
    const source = sourceRef.current?.getBoundingClientRect()
    const target = targetRef.current?.getBoundingClientRect()
    if (!source || !target || source.width < 1 || target.width < 1) {
      finish()
      return
    }
    setPlan(buildCrumplePlan(source, target, prefersReducedMotion()))
  }, [active, sourceRef, targetRef, finish])

  if (typeof document === 'undefined' || !active || !plan) return null

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      <CrumpleRun plan={plan} onDone={finish} />
    </div>,
    document.body,
  )
}
