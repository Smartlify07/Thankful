import { EASE_BOUNCE, EASE_CRUMPLE } from '@/lib/studio/motion'

export type RectLike = {
  left: number
  top: number
  width: number
  height: number
}

export type CrumpleKeyframe = {
  offset: number
  opacity?: number
  transform?: string
  easing?: string
}

export type CrumplePlan = {
  left: number
  top: number
  width: number
  height: number
  startTransform: string
  sheetPoints: string
  ballPoints: string
  inkPaths: string[]
  creasePaths: string[]
  durationMs: number
  reducedMotion: boolean
  wrapper: CrumpleKeyframe[]
  sheet: CrumpleKeyframe[]
  ball: CrumpleKeyframe[]
}

export const CRUMPLE_DURATION_MS = 700
export const REDUCED_CRUMPLE_DURATION_MS = 150

const SHEET_SEEDS = [0.1, -0.25, 0.18, -0.12, 0.22, -0.18, 0.08, -0.2, 0.16, -0.1, 0.24, -0.16]
const BALL_SEEDS = [1, 0.88, 1.08, 0.92, 1.05, 0.86, 1.1, 0.95, 1.02, 0.9, 1.06, 0.94]

const round = (value: number) => Math.round(value * 10) / 10
const scale = (value: number) => Math.round(value * 1000) / 1000
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

function sheetPolygon(width: number, height: number): string {
  const ix = Math.max(1, width * 0.012)
  const iy = Math.max(1, height * 0.012)
  const ax = Math.max(2, width * 0.018)
  const ay = Math.max(2, height * 0.022)
  const s = SHEET_SEEDS
  const points: Array<[number, number]> = [
    [ix + s[0] * ax * 0.5, iy + s[3] * ay * 0.5],
    [width * 0.34 + s[1] * ax, iy + s[4] * ay],
    [width * 0.68 + s[2] * ax, iy + s[5] * ay],
    [width - ix + s[6] * ax * 0.5, iy + s[7] * ay * 0.5],
    [width - ix + s[8] * ax, height * 0.36 + s[0] * ay],
    [width - ix + s[9] * ax, height * 0.7 + s[1] * ay],
    [width - ix + s[10] * ax * 0.5, height - iy + s[2] * ay * 0.5],
    [width * 0.66 + s[3] * ax, height - iy + s[4] * ay],
    [width * 0.32 + s[5] * ax, height - iy + s[6] * ay],
    [ix + s[7] * ax * 0.5, height - iy + s[8] * ay * 0.5],
    [ix + s[0] * ax, height * 0.68 + s[9] * ay],
    [ix + s[1] * ax, height * 0.34 + s[10] * ay],
  ]
  return points.map(([x, y]) => `${round(x)},${round(y)}`).join(' ')
}

function ballPolygon(width: number, height: number, radius: number): string {
  const cx = width / 2
  const cy = height / 2
  const count = BALL_SEEDS.length
  const points: string[] = []
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2
    const r = radius * BALL_SEEDS[i]
    points.push(`${round(cx + Math.cos(angle) * r)},${round(cy + Math.sin(angle) * r)}`)
  }
  return points.join(' ')
}

function scribblePaths(width: number, height: number): string[] {
  const fractions = [0.62, 0.86, 0.8, 0.54]
  const paths: string[] = []
  fractions.forEach((fraction, index) => {
    const y = 118 + index * 32
    if (y > height - 86) return
    const x1 = Math.min(42, width * 0.16)
    const x2 = x1 + (width - x1 * 2) * fraction
    const mid = (x1 + x2) / 2
    paths.push(
      `M ${round(x1)} ${y} C ${round(mid - 30)} ${y - 4}, ${round(mid + 30)} ${y + 4}, ${round(x2)} ${y}`,
    )
  })
  return paths
}

function creasePaths(width: number, height: number, r: number): string[] {
  const cx = width / 2
  const cy = height / 2
  const p = (x: number, y: number) => `${round(cx + r * x)} ${round(cy + r * y)}`
  return [
    `M ${p(-0.62, -0.1)} Q ${p(-0.1, -0.5)} ${p(0.5, -0.24)}`,
    `M ${p(-0.4, 0.52)} Q ${p(0, 0.12)} ${p(0.56, 0.42)}`,
    `M ${p(-0.18, -0.66)} Q ${p(-0.34, 0)} ${p(-0.08, 0.68)}`,
  ]
}

function quadraticThrough(
  from: { x: number; y: number },
  control: { x: number; y: number },
  to: { x: number; y: number },
  t: number,
) {
  const u = 1 - t
  return {
    x: u * u * from.x + 2 * u * t * control.x + t * t * to.x,
    y: u * u * from.y + 2 * u * t * control.y + t * t * to.y,
  }
}

/**
 * Pure timeline + geometry for the sheet → bin crumple overlay.
 * Works in viewport coordinates; the caller measures both rects.
 */
export function buildCrumplePlan(
  source: RectLike,
  target: RectLike,
  reducedMotion: boolean,
): CrumplePlan {
  const width = Math.max(1, source.width)
  const height = Math.max(1, source.height)
  const radius = Math.max(8, Math.min(width, height) * 0.18)
  const sheetPoints = sheetPolygon(width, height)
  const ballPoints = ballPolygon(width, height, radius)
  const ink = scribblePaths(width, height)
  const creases = creasePaths(width, height, radius)
  const startTransform = 'translate(0px, 0px) scale(1) rotate(0deg)'

  if (reducedMotion) {
    return {
      left: source.left,
      top: source.top,
      width,
      height,
      startTransform,
      sheetPoints,
      ballPoints,
      inkPaths: ink,
      creasePaths: creases,
      durationMs: REDUCED_CRUMPLE_DURATION_MS,
      reducedMotion: true,
      wrapper: [
        { offset: 0, opacity: 1, transform: startTransform, easing: 'ease-out' },
        { offset: 1, opacity: 0, transform: startTransform },
      ],
      sheet: [
        { offset: 0, opacity: 1 },
        { offset: 1, opacity: 1 },
      ],
      ball: [
        { offset: 0, opacity: 0 },
        { offset: 1, opacity: 0 },
      ],
    }
  }

  const center = { x: source.left + width / 2, y: source.top + height / 2 }
  const mouth = {
    x: target.left + target.width / 2,
    y: target.top + target.height * 0.2,
  }
  const control = {
    x: (center.x + mouth.x) / 2,
    y:
      Math.min(center.y, mouth.y) -
      Math.max(36, Math.abs(mouth.y - center.y) * 0.24),
  }
  const finalScale = clamp((target.width * 0.44) / (radius * 2), 0.2, 0.85)
  const foldScale = clamp(finalScale * 1.36, 0.4, 1)
  const flightScale = clamp(foldScale * 1.55, 0.78, 1)

  const frame = (x: number, y: number, s: number, deg: number) =>
    `translate(${round(x - center.x)}px, ${round(y - center.y)}px) scale(${scale(s)}) rotate(${round(deg)}deg)`

  const early = quadraticThrough(center, control, mouth, 0.36)
  const late = quadraticThrough(center, control, mouth, 0.78)
  const lift = Math.max(12, target.height * 0.16)
  const dip = Math.max(2, target.height * 0.03)
  const sink = Math.max(8, target.height * 0.12)

  const wrapper: CrumpleKeyframe[] = [
    { offset: 0, transform: frame(center.x, center.y, 1, 0), easing: EASE_CRUMPLE },
    { offset: 0.28, transform: frame(early.x, early.y, flightScale, -9), easing: EASE_CRUMPLE },
    { offset: 0.5, transform: frame(late.x, late.y, foldScale, 16), easing: EASE_CRUMPLE },
    { offset: 0.7, transform: frame(mouth.x, mouth.y, finalScale, 10), easing: EASE_BOUNCE },
    { offset: 0.78, transform: frame(mouth.x, mouth.y - lift, finalScale * 1.04, 17), easing: 'ease-in' },
    { offset: 0.85, transform: frame(mouth.x, mouth.y + dip, finalScale * 0.93, 8), easing: EASE_BOUNCE },
    { offset: 0.92, transform: frame(mouth.x, mouth.y - lift * 0.5, finalScale * 0.98, 13), easing: 'ease-in' },
    { offset: 1, transform: frame(mouth.x, mouth.y + sink, finalScale * 0.72, 18) },
  ]

  const sheet: CrumpleKeyframe[] = [
    { offset: 0, opacity: 1 },
    { offset: 0.18, opacity: 1 },
    { offset: 0.28, opacity: 0.35 },
    { offset: 0.36, opacity: 0 },
    { offset: 1, opacity: 0 },
  ]

  const ball: CrumpleKeyframe[] = [
    { offset: 0, opacity: 0 },
    { offset: 0.18, opacity: 0 },
    { offset: 0.34, opacity: 1 },
    { offset: 0.86, opacity: 1 },
    { offset: 1, opacity: 0 },
  ]

  return {
    left: source.left,
    top: source.top,
    width,
    height,
    startTransform,
    sheetPoints,
    ballPoints,
    inkPaths: ink,
    creasePaths: creases,
    durationMs: CRUMPLE_DURATION_MS,
    reducedMotion: false,
    wrapper,
    sheet,
    ball,
  }
}
