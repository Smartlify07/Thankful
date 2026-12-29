import './paper.css'
import './scene.css'
import { initGiftBox3d } from './box3d'
import { formatLockEta, formatLockWhen, isLockedAt } from './lock'
import { OCCASION_CONFETTI_COUNT } from './occasions'

/**
 * Thankful gift runtime — interaction controller.
 *
 * The scene markup is server-rendered by renderGiftHtml(); this script only
 * wires the open/close choreography: pointer tilt, box hop, lid spring,
 * one-shot confetti pop, sheet reveal + focus, and the reduced-motion branch.
 * No network access; everything (including three.js) is bundled inline.
 */

const OPEN_DELAY_MS = 620
const CLOSE_DELAY_MS = 260
const CONFETTI_COUNT = 18
const CONFETTI_COLORS = [
  '#FF5A4A',
  '#FFD34E',
  '#74E0B5',
  '#62C8FF',
  '#FFF7E8',
  '#FFE16B',
]

type GiftState = 'closed' | 'opening' | 'open' | 'closing'

const OPEN_LABEL_FALLBACK = 'Open your gift'
const LOCK_TICK_MS = 1000

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Standalone files have no parent; the app's gift page listens for this. */
function notifyParent(type: string): void {
  if (window.parent === window) return
  window.parent.postMessage({ type }, '*')
}

function readOpensAtMs(element: HTMLElement | null): number {
  if (!element?.textContent) return Number.NaN
  try {
    const parsed = JSON.parse(element.textContent) as { opensAt?: unknown }
    return typeof parsed.opensAt === 'string'
      ? Date.parse(parsed.opensAt)
      : Number.NaN
  } catch {
    return Number.NaN
  }
}

function boot(): void {
  const root = document.getElementById('gift')
  const stage = document.getElementById('gift-stage')
  const boxBtn = document.getElementById('gift-box')
  const sheetWrap = document.getElementById('gift-sheet-wrap')
  const sheet = document.getElementById('gift-sheet')
  const closeBtn = document.getElementById('gift-close')
  const confettiLayer = document.getElementById('gift-confetti')

  if (
    !(root instanceof HTMLElement) ||
    !(stage instanceof HTMLElement) ||
    !(boxBtn instanceof HTMLButtonElement) ||
    !(sheetWrap instanceof HTMLElement) ||
    !(sheet instanceof HTMLElement) ||
    !(closeBtn instanceof HTMLButtonElement) ||
    !(confettiLayer instanceof HTMLElement)
  ) {
    return
  }

  // Local aliases keep the non-null element types inside the closures below.
  const giftRoot: HTMLElement = root
  const stageEl: HTMLElement = stage
  const boxEl: HTMLButtonElement = boxBtn
  const sheetWrapEl: HTMLElement = sheetWrap
  const sheetEl: HTMLElement = sheet
  const closeEl: HTMLButtonElement = closeBtn
  const confettiEl: HTMLElement = confettiLayer

  const motionQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null
  const reducedMotion = (): boolean =>
    motionQuery !== null && motionQuery.matches

  // Three.js box inside the button; null when WebGL is unavailable, in which
  // case the CSS box stays visible as the fallback.
  const box3dMount = document.getElementById('gift-box-3d')
  const box3d =
    box3dMount instanceof HTMLElement
      ? initGiftBox3d({
          mount: box3dMount,
          giftRoot,
          reducedMotion,
        })
      : null

  // Occasion boxes burst more confetti than the classic box.
  const occasion = giftRoot.dataset.occasion
  const confettiCount = occasion ? OCCASION_CONFETTI_COUNT : CONFETTI_COUNT

  const lockEtaEl = document.getElementById('gift-lock-eta')
  const lockWhenEl = document.getElementById('gift-lock-when')
  const openLabel = boxEl.getAttribute('aria-label') ?? OPEN_LABEL_FALLBACK
  const opensAtMs = readOpensAtMs(document.getElementById('gift-payload'))
  let locked = isLockedAt(opensAtMs, Date.now())
  const wasLocked = locked
  let lockTimer = 0

  let state: GiftState = 'closed'
  const timers = new Set<number>()

  function later(callback: () => void, delay: number): void {
    const id = window.setTimeout(() => {
      timers.delete(id)
      callback()
    }, delay)
    timers.add(id)
  }

  function clearTimers(): void {
    for (const id of timers) window.clearTimeout(id)
    timers.clear()
  }

  function stopLockTimer(): void {
    if (lockTimer) window.clearInterval(lockTimer)
    lockTimer = 0
  }

  function tickLock(): void {
    const now = Date.now()
    if (!isLockedAt(opensAtMs, now)) {
      locked = false
      giftRoot.removeAttribute('data-locked')
      boxEl.removeAttribute('aria-disabled')
      boxEl.setAttribute('aria-label', openLabel)
      stopLockTimer()
      notifyParent('thankful:gift-unlocked')
      return
    }
    if (lockEtaEl) lockEtaEl.textContent = formatLockEta(opensAtMs, now)
  }

  if (locked) {
    giftRoot.setAttribute('data-locked', 'true')
    boxEl.setAttribute('aria-disabled', 'true')
    boxEl.setAttribute(
      'aria-label',
      `This gift opens on ${formatLockWhen(opensAtMs)}. It is still sealed.`,
    )
    if (lockWhenEl) lockWhenEl.textContent = formatLockWhen(opensAtMs)
    tickLock()
    lockTimer = window.setInterval(tickLock, LOCK_TICK_MS)
  }

  function resetTilt(): void {
    giftRoot.style.setProperty('--tilt-x', '0')
    giftRoot.style.setProperty('--tilt-y', '0')
  }

  /** One pop: ~18 coloured CSS pieces burst from the box, then fall away. */
  function spawnConfetti(): void {
    if (reducedMotion()) return
    confettiEl.replaceChildren()

    const spread = clamp(
      Math.min(window.innerWidth, window.innerHeight) / 760,
      0.62,
      1,
    )

    for (let i = 0; i < confettiCount; i += 1) {
      const piece = document.createElement('span')
      const shape =
        i % 3 === 0 ? 'cf-dot' : i % 3 === 1 ? 'cf-rect' : 'cf-strip'
      piece.className = `cf ${shape}`

      const size = 8 + Math.round(Math.random() * 7)
      const width = size
      const height =
        shape === 'cf-dot'
          ? size
          : shape === 'cf-strip'
            ? Math.round(size * (2.1 + Math.random() * 1.4))
            : Math.round(size * 0.62)

      piece.style.width = `${width}px`
      piece.style.height = `${height}px`
      piece.style.marginLeft = `${-width / 2}px`
      piece.style.marginTop = `${-height / 2}px`
      piece.style.backgroundColor = CONFETTI_COLORS[i % CONFETTI_COLORS.length]
      confettiEl.appendChild(piece)

      // Fan upward and outward from the box, then drop with a little gravity.
      const t = i / (confettiCount - 1)
      const angleDeg = -168 + t * 156 + (Math.random() * 14 - 7)
      const angle = (angleDeg * Math.PI) / 180
      const distance = (185 + Math.random() * 175) * spread
      const dx = Math.cos(angle) * distance
      const rise = Math.sin(angle) * distance
      const fall = (95 + Math.random() * 80) * spread
      const rot = (Math.random() - 0.5) * 760
      const duration = 820 + Math.random() * 420
      const delay = Math.random() * 70

      const keyframes: Array<Keyframe> = [
        {
          transform: 'translate(0px, 0px) rotate(0deg) scale(0.5)',
          opacity: 1,
        },
        {
          transform:
            `translate(${dx * 0.64}px, ${rise * 0.74}px) ` +
            `rotate(${rot * 0.55}deg) scale(1)`,
          opacity: 1,
          offset: 0.48,
        },
        {
          transform:
            `translate(${dx}px, ${rise + fall}px) ` +
            `rotate(${rot}deg) scale(0.85)`,
          opacity: 0,
        },
      ]

      if (typeof piece.animate === 'function') {
        const animation = piece.animate(keyframes, {
          duration,
          delay,
          easing: 'cubic-bezier(0.16, 0.7, 0.3, 1)',
          fill: 'both',
        })
        animation.addEventListener('finish', () => piece.remove())
      }
      window.setTimeout(() => piece.remove(), duration + delay + 180)
    }
  }

  function focusSheetAfterPaint(): void {
    window.requestAnimationFrame(() => {
      if (state === 'open') sheetEl.focus({ preventScroll: true })
    })
  }

  function revealSheet(): void {
    sheetWrapEl.removeAttribute('inert')
    sheetWrapEl.setAttribute('aria-hidden', 'false')
    focusSheetAfterPaint()
  }

  function openGift(): void {
    if (locked) {
      // Not yet: a small shake says "wait" without opening anything.
      box3d?.nudge()
      if (!reducedMotion()) {
        giftRoot.classList.add('is-nudging')
        later(() => giftRoot.classList.remove('is-nudging'), 460)
      }
      return
    }
    if (state !== 'closed') return
    clearTimers()
    resetTilt()
    giftRoot.classList.remove('is-closing')
    box3d?.hop()

    if (reducedMotion()) {
      state = 'open'
      giftRoot.dataset.state = 'open'
      giftRoot.classList.add('is-opening', 'is-open')
      revealSheet()
      if (wasLocked) notifyParent('thankful:gift-opened')
      return
    }

    state = 'opening'
    giftRoot.dataset.state = 'opening'
    giftRoot.classList.add('is-opening')
    later(spawnConfetti, 60)
    later(() => {
      state = 'open'
      giftRoot.dataset.state = 'open'
      giftRoot.classList.add('is-open')
      revealSheet()
      if (wasLocked) notifyParent('thankful:gift-opened')
    }, OPEN_DELAY_MS)
  }

  function finishClose(): void {
    sheetWrapEl.setAttribute('inert', '')
    sheetWrapEl.setAttribute('aria-hidden', 'true')
    state = 'closed'
    giftRoot.dataset.state = 'closed'
    giftRoot.classList.remove('is-closing')
    boxEl.focus({ preventScroll: true })
  }

  function closeGift(): void {
    if (state !== 'open' && state !== 'opening') return
    clearTimers()
    const reduced = reducedMotion()
    state = 'closing'
    giftRoot.dataset.state = 'closed'
    // `is-closing` snaps the lid back onto the cube instead of replaying the
    // spring backwards while the box fades back in.
    giftRoot.classList.add('is-closing')
    giftRoot.classList.remove('is-open', 'is-opening')
    box3d?.reset()
    confettiEl.replaceChildren()

    if (reduced) {
      finishClose()
      return
    }
    later(finishClose, CLOSE_DELAY_MS)
  }

  boxEl.addEventListener('click', openGift)
  closeEl.addEventListener('click', closeGift)

  // The online gift's postscript asks the app around the iframe to open the
  // desk; a standalone offline file renders no such button.
  const ownBtn = document.getElementById('gift-own')
  if (ownBtn instanceof HTMLButtonElement) {
    ownBtn.addEventListener('click', () =>
      notifyParent('thankful:make-your-own'),
    )
  }

  // Tapping a photo lifts it aside so words underneath can be read; tap again
  // to put it back exactly where the sender placed it.
  const photoButtons =
    sheetEl.querySelectorAll<HTMLButtonElement>('.sheet-photo')
  for (const photo of photoButtons) {
    photo.addEventListener('click', () => {
      const lifted = photo.getAttribute('data-lifted') === 'true'
      if (lifted) photo.removeAttribute('data-lifted')
      else photo.setAttribute('data-lifted', 'true')
      photo.setAttribute('aria-pressed', String(!lifted))
    })
  }

  // Subtle pointer tilt while the box is closed (disabled on touch/reduced).
  stageEl.addEventListener('pointermove', (event: PointerEvent) => {
    if (
      state !== 'closed' ||
      reducedMotion() ||
      event.pointerType === 'touch'
    ) {
      return
    }
    const rect = boxEl.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const nx = clamp(
      (event.clientX - (rect.left + rect.width / 2)) / (rect.width * 1.5),
      -1,
      1,
    )
    const ny = clamp(
      (event.clientY - (rect.top + rect.height / 2)) / (rect.height * 1.5),
      -1,
      1,
    )
    giftRoot.style.setProperty('--tilt-y', (nx * 8).toFixed(1))
    giftRoot.style.setProperty('--tilt-x', (-ny * 6).toFixed(1))
    box3d?.setTilt(nx, ny)
  })
  stageEl.addEventListener('pointerleave', () => {
    resetTilt()
    box3d?.resetTilt()
  })
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true })
} else {
  boot()
}
