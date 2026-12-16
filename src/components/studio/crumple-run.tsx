import { useEffect, useId, useRef } from 'react'
import { CrumpleArt } from '@/components/studio/crumple-art'
import type { CrumplePlan } from '@/lib/studio/crumple-plan'

export type CrumpleRunProps = {
  plan: CrumplePlan
  onDone: () => void
}

/** Runs one crumple plan with WAAPI inside a fixed overlay element. */
export function CrumpleRun({ plan, onDone }: CrumpleRunProps) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const sheetRef = useRef<SVGSVGElement>(null)
  const ballRef = useRef<SVGSVGElement>(null)
  const clipId = `crumple-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  useEffect(() => {
    const wrapper = wrapperRef.current
    const sheet = sheetRef.current
    const ball = ballRef.current
    if (!wrapper || !sheet || !ball) {
      onDone()
      return
    }
    const options: KeyframeAnimationOptions = {
      duration: plan.durationMs,
      fill: 'both',
      easing: 'linear',
    }
    const animations = [
      wrapper.animate(plan.wrapper, options),
      sheet.animate(plan.sheet, options),
      ball.animate(plan.ball, options),
    ]
    let cancelled = false
    Promise.all(animations.map((animation) => animation.finished)).then(
      () => {
        if (!cancelled) onDone()
      },
      () => undefined,
    )
    return () => {
      cancelled = true
      animations.forEach((animation) => animation.cancel())
    }
  }, [plan, onDone])

  return (
    <div
      ref={wrapperRef}
      className="pointer-events-none fixed will-change-transform"
      style={{
        left: plan.left,
        top: plan.top,
        width: plan.width,
        height: plan.height,
        transform: plan.startTransform,
        transformOrigin: '50% 50%',
      }}
    >
      <CrumpleArt
        plan={plan}
        sheetRef={sheetRef}
        ballRef={ballRef}
        clipId={clipId}
      />
    </div>
  )
}
