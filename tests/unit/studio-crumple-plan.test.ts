import { describe, expect, it } from 'vitest'
import {
  CRUMPLE_DURATION_MS,
  REDUCED_CRUMPLE_DURATION_MS,
  buildCrumplePlan,
} from '@/lib/studio/crumple-plan'

const source = { left: 120, top: 180, width: 640, height: 420 }
const target = { left: 880, top: 620, width: 128, height: 132 }

function translateOf(transform: string | undefined) {
  const match = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(transform ?? '')
  if (!match) throw new Error(`No translate in "${transform}"`)
  return { x: Number(match[1]), y: Number(match[2]) }
}

describe('buildCrumplePlan (full motion)', () => {
  const plan = buildCrumplePlan(source, target, false)

  it('anchors the overlay to the source rect and runs for 700ms', () => {
    expect(plan.left).toBe(source.left)
    expect(plan.top).toBe(source.top)
    expect(plan.width).toBe(source.width)
    expect(plan.height).toBe(source.height)
    expect(plan.durationMs).toBe(CRUMPLE_DURATION_MS)
    expect(plan.reducedMotion).toBe(false)
  })

  it('keeps offsets ordered from 0 to 1 on every track', () => {
    for (const track of [plan.wrapper, plan.sheet, plan.ball]) {
      const offsets = track.map((frame) => frame.offset)
      expect(offsets[0]).toBe(0)
      expect(offsets[offsets.length - 1]).toBe(1)
      for (let i = 1; i < offsets.length; i += 1) {
        expect(offsets[i]).toBeGreaterThan(offsets[i - 1])
      }
    }
  })

  it('uses the crumple curve and lands the ball at the bin mouth', () => {
    expect(plan.wrapper[0].easing).toBe('cubic-bezier(0.55, 0, 0.35, 1)')
    const centerX = source.left + source.width / 2
    const centerY = source.top + source.height / 2
    const mouth = {
      x: target.left + target.width / 2,
      y: target.top + target.height * 0.2,
    }
    expect(plan.wrapper[0].transform).toContain('translate(0px, 0px)')
    const arrival = translateOf(plan.wrapper[3].transform)
    expect(arrival.x).toBeCloseTo(mouth.x - centerX, 0)
    expect(arrival.y).toBeCloseTo(mouth.y - centerY, 0)
  })

  it('adds two small bounces after arriving at the bin', () => {
    const arrival = translateOf(plan.wrapper[3].transform)
    const bounceOne = translateOf(plan.wrapper[4].transform)
    const bounceTwo = translateOf(plan.wrapper[6].transform)
    const settle = translateOf(plan.wrapper[7].transform)
    expect(bounceOne.y).toBeLessThan(arrival.y)
    expect(bounceTwo.y).toBeLessThan(arrival.y + 0.1)
    expect(bounceOne.y).toBeLessThan(bounceTwo.y)
    expect(bounceTwo.y).toBeLessThan(arrival.y)
    expect(settle.y).toBeGreaterThan(arrival.y)
    expect(plan.wrapper[3].offset).toBeGreaterThanOrEqual(0.65)
  })

  it('crossfades the wobbly paper into the crumpled ball', () => {
    expect(plan.sheet[0].opacity).toBe(1)
    expect(plan.sheet[plan.sheet.length - 1].opacity).toBe(0)
    expect(plan.ball[0].opacity).toBe(0)
    expect(plan.ball.some((frame) => frame.opacity === 1)).toBe(true)
    expect(plan.ball[plan.ball.length - 1].opacity).toBe(0)
  })

  it('emits valid wobbly polygons and crease paths', () => {
    for (const polygon of [plan.sheetPoints, plan.ballPoints]) {
      const points = polygon.split(' ')
      expect(points).toHaveLength(12)
      for (const point of points) {
        const [x, y] = point.split(',').map(Number)
        expect(Number.isFinite(x)).toBe(true)
        expect(Number.isFinite(y)).toBe(true)
      }
    }
    expect(plan.creasePaths).toHaveLength(3)
    expect(plan.inkPaths.length).toBeGreaterThan(0)
    expect(plan.ballPoints).not.toBe(plan.sheetPoints)
  })
})

describe('buildCrumplePlan (reduced motion)', () => {
  const plan = buildCrumplePlan(source, target, true)

  it('fades quickly instead of travelling', () => {
    expect(plan.durationMs).toBe(REDUCED_CRUMPLE_DURATION_MS)
    expect(plan.reducedMotion).toBe(true)
    expect(plan.wrapper[0].opacity).toBe(1)
    expect(plan.wrapper[1].opacity).toBe(0)
    expect(plan.wrapper[1].transform).toBe(plan.wrapper[0].transform)
    expect(plan.wrapper[0].transform).toBe(plan.startTransform)
    expect(plan.ball.every((frame) => frame.opacity === 0)).toBe(true)
  })
})
