import {
  AmbientLight,
  DirectionalLight,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three'
import { buildGiftBox, readBoxPalette } from './box3d-build'

/**
 * Three.js gift box: idle bob, pointer tilt, the 620ms hop with the lid
 * springing off, and a lock nudge. Rendered into a transparent canvas that
 * fills the existing #gift-box button, so the button stays the click target
 * and the CSS box remains the no-WebGL fallback.
 */

export interface GiftBox3d {
  setTilt: (nx: number, ny: number) => void
  resetTilt: () => void
  hop: () => void
  nudge: () => void
  reset: () => void
  dispose: () => void
}

interface GiftBox3dOptions {
  mount: HTMLElement
  giftRoot: HTMLElement
  reducedMotion: () => boolean
}

const BASE_X = 0.22
const BASE_Y = -0.62
const BASE_Z = -0.05
/** The box was framed for a mount 2x its height; zoom compensates for growth. */
const REFERENCE_MOUNT_RATIO = 2
/** Furthest the hop + flying lid reach from the button centre, in box sizes. */
const FLIGHT_REACH = { up: 1.7, down: 1, side: 1.42 }
const VIEWPORT_MARGIN = 10
const HOP_MS = 620
const LID_DELAY_MS = 110
const LID_MS = 760
const NUDGE_MS = 440

type Key = readonly [number, number]

/** Piecewise keyframe track with a smoothstep between keys (bounce feel). */
function track(p: number, keys: ReadonlyArray<Key>): number {
  for (let i = 1; i < keys.length; i += 1) {
    const [t1, v1] = keys[i]
    if (p <= t1) {
      const [t0, v0] = keys[i - 1]
      const q = (p - t0) / (t1 - t0 || 1)
      return v0 + (v1 - v0) * (q * q * (3 - 2 * q))
    }
  }
  return keys[keys.length - 1][1]
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

export function initGiftBox3d(options: GiftBox3dOptions): GiftBox3d | null {
  const { mount, giftRoot, reducedMotion } = options
  const canvas = document.createElement('canvas')
  canvas.className = 'box3d-canvas'
  canvas.setAttribute('aria-hidden', 'true')

  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    })
  } catch {
    return null
  }
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = SRGBColorSpace

  const scene = new Scene()
  const camera = new PerspectiveCamera(32, 1, 0.1, 50)
  camera.position.set(0, 0.45, 5.4)
  camera.lookAt(0, 0, 0)
  scene.add(new AmbientLight(0xfff4e0, 1.6))
  const key = new DirectionalLight(0xfff1cf, 2.4)
  key.position.set(3, 5, 4)
  const fill = new DirectionalLight(0x9fb8ff, 1.1)
  fill.position.set(-4, 1.5, -3)
  scene.add(key, fill)

  const { gift, lid, shadow } = buildGiftBox(readBoxPalette(giftRoot))
  scene.add(gift, shadow)
  mount.appendChild(canvas)
  giftRoot.dataset.box3d = 'true'

  let raf = 0
  let last = performance.now()
  let openStart = -1
  let nudgeStart = -1
  let tiltX = 0
  let tiltY = 0
  let targetX = 0
  let targetY = 0
  let disposed = false

  function draw(now: number): void {
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    const t = now / 1000
    const k = 1 - Math.exp(-dt * 10)
    tiltX += (targetX - tiltX) * k
    tiltY += (targetY - tiltY) * k

    let rotX = BASE_X + tiltX
    let rotY = BASE_Y + tiltY
    let rotZ = BASE_Z
    let lift = 0
    let scale = 1

    if (!reducedMotion()) {
      lift += Math.sin(t * 1.15) * 0.03
      rotZ += Math.sin(t * 0.8) * 0.008
    }

    if (openStart >= 0) {
      const hp = (now - openStart) / HOP_MS
      if (hp < 1) {
        lift += track(hp, [
          [0, 0],
          [0.3, 0.52],
          [0.62, 0.16],
          [1, 0],
        ])
        rotX += track(hp, [
          [0, 0],
          [0.3, 0.14],
          [0.62, -0.03],
          [1, 0],
        ])
        rotY += track(hp, [
          [0, 0],
          [0.3, 0.36],
          [0.62, -0.32],
          [1, 0],
        ])
        scale = track(hp, [
          [0, 1],
          [0.3, 1.1],
          [0.62, 1.03],
          [1, 1],
        ])
      }
      const lidP = easeOutCubic(
        clamp01((now - openStart - LID_DELAY_MS) / LID_MS),
      )
      lid.position.set(lidP * 0.55, lidP * 0.95, lidP * 0.28)
      lid.rotation.set(lidP * 0.9, lidP * 0.45, lidP * -0.7)
    }

    if (nudgeStart >= 0) {
      const np = (now - nudgeStart) / NUDGE_MS
      if (np >= 1) {
        nudgeStart = -1
      } else {
        rotZ += Math.sin(np * Math.PI * 4) * 0.14 * (1 - np)
      }
    }

    gift.position.y = lift
    gift.rotation.set(rotX, rotY, rotZ)
    gift.scale.setScalar(scale)
    // The shadow pulls in as the box rises, so the hop reads as height.
    shadow.scale.setScalar(Math.max(0.6, 1 - lift * 0.7))
    renderer.render(scene, camera)
  }

  function frame(now: number): void {
    raf = 0
    draw(now)
    if (!reducedMotion() && giftRoot.dataset.state !== 'open') {
      raf = requestAnimationFrame(frame)
    }
  }

  function requestRender(): void {
    if (raf || disposed || document.hidden) return
    if (giftRoot.dataset.state === 'open') return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  /** Shrinks the view slightly when the flight would touch a viewport edge. */
  function fitZoom(host: DOMRect, baseZoom: number): number {
    if (host.width <= 0 || host.height <= 0) return baseZoom
    const cx = host.left + host.width / 2
    const cy = host.top + host.height / 2
    const fit = Math.min(
      (cx - VIEWPORT_MARGIN) / (FLIGHT_REACH.side * host.width),
      (window.innerWidth - cx - VIEWPORT_MARGIN) /
        (FLIGHT_REACH.side * host.width),
      (cy - VIEWPORT_MARGIN) / (FLIGHT_REACH.up * host.height),
      (window.innerHeight - cy - VIEWPORT_MARGIN) /
        (FLIGHT_REACH.down * host.height),
    )
    return baseZoom * Math.min(1, Math.max(0.2, fit))
  }

  function resize(): void {
    const rect = mount.getBoundingClientRect()
    const host = mount.parentElement?.getBoundingClientRect() ?? null
    const width = Math.max(1, Math.round(rect.width))
    const height = Math.max(1, Math.round(rect.height))
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    const baseZoom =
      host && host.height > 0
        ? (REFERENCE_MOUNT_RATIO * host.height) / height
        : 1
    camera.zoom = host ? fitZoom(host, baseZoom) : baseZoom
    camera.updateProjectionMatrix()
    requestRender()
  }

  function onVisibility(): void {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
    } else {
      requestRender()
    }
  }

  const observer =
    typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null
  observer?.observe(mount)
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', onVisibility)
  resize()

  return {
    setTilt(nx, ny) {
      targetX = -ny * 0.12
      targetY = nx * 0.16
      requestRender()
    },
    resetTilt() {
      targetX = 0
      targetY = 0
      requestRender()
    },
    hop() {
      if (openStart >= 0 || reducedMotion()) return
      openStart = performance.now()
      requestRender()
    },
    nudge() {
      if (reducedMotion()) return
      nudgeStart = performance.now()
      requestRender()
    },
    reset() {
      openStart = -1
      nudgeStart = -1
      lid.position.set(0, 0, 0)
      lid.rotation.set(0, 0, 0)
      requestRender()
    },
    dispose() {
      disposed = true
      if (raf) cancelAnimationFrame(raf)
      raf = 0
      observer?.disconnect()
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.remove()
      renderer.dispose()
    },
  }
}
