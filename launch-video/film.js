(() => {
  'use strict'

  const DURATION = 40
  const GIFT_COUNT = 240
  const q = (s) => document.querySelector(s)
  const qa = (s) => Array.from(document.querySelectorAll(s))
  const clamp01 = (v) => Math.min(1, Math.max(0, v))
  const lerp = (a, b, p) => a + (b - a) * p
  const seg = (t, a, b) => clamp01((t - a) / (b - a))

  const E = {
    outCubic: (p) => 1 - Math.pow(1 - p, 3),
    outQuart: (p) => 1 - Math.pow(1 - p, 4),
    inCubic: (p) => p * p * p,
    inOutCubic: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    outExpo: (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
    outBack: (p, c1 = 1.70158) => {
      const c3 = c1 + 1
      return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2)
    },
  }

  function setT(el, o = {}) {
    const { x = 0, y = 0, rot = 0, scale = 1, opacity = 1 } = o
    el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(3)}deg) scale(${scale.toFixed(4)})`
    el.style.opacity = opacity.toFixed(3)
  }

  function entrance(el, t, start, o = {}) {
    const {
      fromX = 0,
      fromY = 60,
      fromS = 0.6,
      fromRot = 0,
      rot = 0,
      dur = 0.62,
      ease = E.outBack,
      bobAmp = 0,
      bobSpeed = 2.2,
      phase = 0,
      fade = true,
    } = o
    const raw = clamp01((t - start) / dur)
    const e = ease(raw)
    const bob = raw >= 1 ? Math.sin((t - start) * bobSpeed + phase) * bobAmp : 0
    setT(el, {
      x: fromX * (1 - e),
      y: fromY * (1 - e) + bob,
      rot: rot + fromRot * (1 - e),
      scale: fromS + (1 - fromS) * e,
      opacity: fade ? clamp01(raw * 6) : 1,
    })
  }

  // ---------- deterministic random + confetti ----------
  function rng(seed) {
    let a = seed >>> 0
    return () => {
      a |= 0
      a = (a + 0x6d2b79f5) | 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }
  const PALETTE = ['#FF5A4A', '#FFD34E', '#74E0B5', '#62C8FF', '#FFF7E8', '#FFE16B']
  const SHAPES = ['dot', 'rect', 'strip']

  function makeBurst(layer, origin, seed, count, start, spread, fallScale = 1) {
    const random = rng(seed)
    const pieces = []
    for (let i = 0; i < count; i += 1) {
      const el = document.createElement('span')
      el.className = 'cf'
      const shape = SHAPES[i % 3]
      const size = 13 + random() * 17
      const w = size
      const h = shape === 'dot' ? size : shape === 'strip' ? size * (2.0 + random() * 1.2) : size * 0.62
      el.style.width = `${w}px`
      el.style.height = `${h}px`
      el.style.background = PALETTE[i % PALETTE.length]
      el.style.borderRadius = shape === 'dot' ? '50%' : shape === 'strip' ? '99px' : '3px'
      el.style.opacity = '0'
      layer.appendChild(el)
      const angle = (-168 + (i / Math.max(1, count - 1)) * 156 + (random() - 0.5) * 18) * (Math.PI / 180)
      const dist = spread * (0.34 + random() * 0.66)
      const fall = (170 + random() * 170) * fallScale
      const dur = 0.85 + random() * 0.55
      const delay = random() * 0.09
      const rot0 = (random() - 0.5) * 140
      const rot = rot0 + (random() - 0.5) * 900
      pieces.push({ el, x0: origin[0], y0: origin[1], angle, dist, fall, dur, delay, rot0, rot })
    }
    return { pieces, start }
  }

  function updateBurst(burst, t) {
    for (const p of burst.pieces) {
      const k = (t - burst.start - p.delay) / p.dur
      if (k <= 0 || k >= 1) {
        p.el.style.opacity = '0'
        continue
      }
      const e = 1 - Math.pow(1 - k, 2.2)
      const x = p.x0 + Math.cos(p.angle) * p.dist * e
      const y = p.y0 + Math.sin(p.angle) * p.dist * e + p.fall * k * k
      const rot = p.rot0 + (p.rot - p.rot0) * k
      p.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${(1 - 0.22 * k).toFixed(3)})`
      p.el.style.opacity = (1 - Math.pow(k, 3.2)).toFixed(3)
    }
  }

  function makeDrizzle(layer, seed, count) {
    const random = rng(seed)
    const pieces = []
    for (let i = 0; i < count; i += 1) {
      const el = document.createElement('span')
      el.className = 'cf'
      const shape = SHAPES[i % 3]
      const size = 12 + random() * 14
      el.style.width = `${size}px`
      el.style.height = `${shape === 'dot' ? size : shape === 'strip' ? size * 2.3 : size * 0.62}px`
      el.style.background = PALETTE[i % PALETTE.length]
      el.style.borderRadius = shape === 'dot' ? '50%' : shape === 'strip' ? '99px' : '3px'
      layer.appendChild(el)
      pieces.push({
        el,
        x0: random() * 1920,
        y0: random() * 1100,
        speed: 80 + random() * 130,
        sway: 18 + random() * 34,
        phase: random() * Math.PI * 2,
        rot0: random() * 360,
        spin: (random() - 0.5) * 110,
      })
    }
    return pieces
  }

  function updateDrizzle(pieces, u) {
    for (const p of pieces) {
      const y = ((p.y0 + p.speed * u) % 1180) - 60
      const x = p.x0 + Math.sin(u * 1.1 + p.phase) * p.sway
      const rot = p.rot0 + p.spin * u
      p.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`
      p.el.style.opacity = '0.9'
    }
  }

  // ---------- cached nodes ----------
  const scenes = {
    sc1: q('#sc1'),
    sc2: q('#sc2'),
    sc3: q('#sc3'),
    sc4: q('#sc4'),
    sc5: q('#sc5'),
    sc6: q('#sc6'),
    sc7: q('#sc7'),
  }
  const brandChip = q('#brand-chip')
  const wipe = q('#wipe')
  const wipePanel = q('#wipe-panel')
  const wipeStripe = q('#wipe-stripe')
  const giftFrame = q('#gift-frame')

  // Scene 1
  const s1 = {
    kicker: q('#s1-kicker'),
    l1: q('#s1-l1'),
    l2: q('#s1-l2'),
    bubble: q('#s1-bubble'),
    cross: qa('#s1-cross i'),
    hand: q('#s1-hand'),
    arrow: q('#s1-arrow'),
    arrowPath: q('#s1-arrow-path'),
    arrowHead: q('#s1-arrow-head'),
    gift: q('#s1-gift'),
    st: [q('#s1-st1'), q('#s1-st2'), q('#s1-st3'), q('#s1-st4'), q('#s1-st5')],
    stRot: [14, -16, 9, -12, 20],
  }

  // Scene 2
  const cards = [q('#card1'), q('#card2'), q('#card3'), q('#card4')]
  const cardStickers = cards.map((c) => c.querySelector('.card-sticker'))
  const s2 = {
    kicker: q('#s2-kicker'),
    title: q('#s2-title'),
    hand: q('#s2-hand'),
    scribble: q('.scribble path'),
    st: [q('#s2-st1'), q('#s2-st2'), q('#s2-st3')],
    stRot: [-14, 13, 10],
  }

  // Scene 3
  const s3 = {
    panel: q('#s3-panel'),
    ray: q('#s3-ray'),
    kicker: q('#s3-kicker'),
    icon: q('.s3-icon'),
    word: q('.s3-word'),
    tag: q('#s3-tag'),
    pills: qa('#s3-pills .mini-pill'),
    st: [q('#s3-st1'), q('#s3-st2'), q('#s3-st3'), q('#s3-st4'), q('#s3-st5'), q('#s3-st6')],
    stRot: [-14, 12, 12, -12, 18, -16],
  }

  // Scene 4
  const s4 = {
    wrap: q('#s4-sheetwrap'),
    rail: qa('#s4-rail .rail-tag'),
    kicker: q('#s4-kicker'),
    title: q('#s4-title'),
    heart: q('.s4-heart'),
    f: [q('#s4-f1'), q('#s4-f2'), q('#s4-f3')],
    typedTo: q('#typed-to'),
    typedBody: q('#typed-body'),
    caretTo: q('#caret-to'),
    caretBody: q('#caret-body'),
    sign: q('#s4-sign'),
    seal: q('#s4-seal'),
    photo: q('#s4-photo'),
  }
  const TO_TEXT = 'To Maya,'
  const BODY_TEXT =
    'Thank you for being the friend\n' +
    'who always remembers the small things.\n' +
    'This year would have felt heavier\n' +
    'without you in it.'

  // Scene 5
  const s5 = {
    kicker: q('#s5-kicker'),
    title: q('#s5-title'),
    sheet: q('#s5-sheet'),
    btn: q('#s5-btn'),
    sealed: q('#s5-sealed'),
    burst: qa('#s5-burst i'),
    cursor: q('#s5-cursor'),
    card: q('#s5-card'),
    row1: q('#s5-row1'),
    row2: q('#s5-row2'),
    badges: qa('#s5-badges .mini-pill'),
    plane: q('#s5-plane'),
    st: [q('#s5-st1'), q('#s5-st2')],
    stRot: [-12, 12],
  }

  // Scene 6
  const s6 = {
    caption: q('#s6-caption'),
    note: q('#s6-note'),
  }

  // Scene 7
  const s7 = {
    kicker: q('#s7-kicker'),
    icon: q('.s7-icon'),
    word: q('.s7-word'),
    tag: q('#s7-tag'),
    cta: q('#s7-cta'),
    hand: q('#s7-hand'),
    fine: q('#s7-fine'),
    st: [q('#s7-st1'), q('#s7-st2'), q('#s7-st3'), q('#s7-st4'), q('#s7-st5'), q('#s7-st6')],
    stRot: [-14, 13, 12, -14, 20, -8],
  }

  // ---------- confetti instances ----------
  const b1 = makeBurst(q('#s1-cf'), [1318, 748], 101, 56, 2.06, 610, 0.95)
  const b3 = makeBurst(q('#s3-cf'), [960, 490], 303, 74, 12.5, 760, 1.05)
  const b5 = makeBurst(q('#s5-cf'), [490, 858], 505, 52, 25.22, 600, 0.95)
  const b6 = makeBurst(q('#s6-cf'), [960, 500], 606, 66, 29.9, 760, 1.0)
  const b7 = makeBurst(q('#s7-cf'), [960, 430], 707, 46, 36.42, 720, 1.05)
  const d7 = makeDrizzle(q('#s7-cf'), 808, 26)

  // ---------- gift frame preload ----------
  const giftImgs = []
  for (let i = 0; i < GIFT_COUNT; i += 1) {
    const im = new Image()
    im.src = `./assets/clips/gift/frame-${String(i + 1).padStart(4, '0')}.jpg`
    giftImgs.push(im)
  }

  // ================= SCENE RENDERERS =================
  function renderS1(t) {
    // kicker
    {
      const raw = seg(t, 0.08, 0.58)
      const e = E.outCubic(raw)
      const pop = E.outBack(raw, 1.4)
      setT(s1.kicker, { y: -34 * (1 - e), scale: 0.66 + 0.34 * pop, opacity: clamp01(raw * 4) })
    }
    // headline lines
    {
      const p1 = seg(t, 0.18, 0.95)
      const e1 = E.outExpo(p1)
      setT(s1.l1, { y: 120 * (1 - e1), opacity: clamp01(p1 * 4) })
      const p2 = seg(t, 0.38, 1.22)
      const e2 = E.outExpo(p2)
      setT(s1.l2, { y: 175 * (1 - e2), rot: -3 * (1 - e2), opacity: clamp01(p2 * 4) })
    }
    // stickers
    const stStarts = [0.33, 0.52, 0.72, 0.92, 1.12]
    s1.st.forEach((el, i) => {
      entrance(el, t, stStarts[i], {
        fromS: 0.01,
        fromY: -70,
        fromRot: 40,
        rot: s1.stRot[i],
        dur: 0.56,
        bobAmp: 7,
        bobSpeed: 2.1,
        phase: i * 1.2,
      })
    })
    // bubble
    {
      const pb = seg(t, 0.95, 1.6)
      const eb = E.outBack(pb, 1.35)
      let y = 118 * (1 - eb)
      let rot = -5 - 13 * (1 - eb)
      let scale = 0.45 + 0.55 * eb
      if (pb >= 1) y += Math.sin(t * 2.1) * 3
      if (t >= 1.72) {
        const dt = t - 1.72
        rot += Math.sin(dt * 29) * Math.exp(-dt * 9) * 5
      }
      setT(s1.bubble, { y, rot, scale, opacity: clamp01(pb * 5) })
    }
    // cross
    {
      const pc = seg(t, 1.72, 2.08)
      const ec = E.outBack(pc, 1.7)
      s1.cross[0].style.transform = `rotate(-15deg) scaleX(${ec.toFixed(4)})`
      s1.cross[1].style.transform = `rotate(-8deg) scaleX(${ec.toFixed(4)})`
    }
    // hand label
    entrance(s1.hand, t, 1.9, {
      fromY: 12,
      fromS: 0.45,
      fromRot: -10,
      rot: -4,
      dur: 0.5,
      bobAmp: 2.4,
      bobSpeed: 2.4,
      phase: 0.6,
    })
    // arrow
    {
      const pa = seg(t, 2.0, 2.5)
      const ea = E.outCubic(pa)
      s1.arrow.style.opacity = clamp01(pa * 3)
      s1.arrowPath.style.strokeDashoffset = String(340 * (1 - ea))
      s1.arrowHead.style.opacity = String(seg(t, 2.28, 2.48))
    }
    // gift card
    entrance(s1.gift, t, 2.04, {
      fromY: 125,
      fromS: 0.35,
      fromRot: 12,
      rot: 4,
      dur: 0.7,
      bobAmp: 4.5,
      bobSpeed: 2.0,
      phase: 0.8,
    })
    updateBurst(b1, t)
  }

  function renderS2(t) {
    {
      const raw = seg(t, 4.1, 4.58)
      const e = E.outCubic(raw)
      const pop = E.outBack(raw, 1.4)
      setT(s2.kicker, { y: -40 * (1 - e), scale: 0.66 + 0.34 * pop, opacity: clamp01(raw * 4) })
    }
    {
      const p = seg(t, 4.2, 4.86)
      const e = E.outBack(p, 1.15)
      setT(s2.title, { y: 72 * (1 - e), scale: 0.86 + 0.14 * e, opacity: clamp01(p * 4) })
    }
    {
      const ps = seg(t, 4.55, 4.96)
      s2.scribble.style.strokeDasharray = '260'
      s2.scribble.style.strokeDashoffset = String(260 * (1 - E.outCubic(ps)))
    }
    entrance(s2.hand, t, 4.78, {
      fromY: 18,
      fromS: 0.35,
      fromRot: 14,
      rot: 6,
      dur: 0.55,
      bobAmp: 3,
      bobSpeed: 2.2,
    })
    const stStarts = [4.14, 4.4, 4.58]
    s2.st.forEach((el, i) => {
      entrance(el, t, stStarts[i], {
        fromS: 0.01,
        fromY: -60,
        fromRot: 35,
        rot: s2.stRot[i],
        dur: 0.56,
        bobAmp: 7,
        bobSpeed: 2.1,
        phase: i * 1.3,
      })
    })

    const cardStarts = [4.3, 5.85, 7.4, 8.95]
    const baseRots = [-2.4, 1.8, -1.6, 2.4]
    const stickerRots = [12, -14, 11, -10]
    cards.forEach((card, i) => {
      const start = cardStarts[i]
      const raw = seg(t, start, start + 0.68)
      const e = E.outBack(raw, 1.35)
      const dir = i % 2 === 0 ? -1 : 1
      const bob = raw >= 1 ? Math.sin((t - start) * 2.2 + i * 1.4) * 2.8 : 0
      setT(card, {
        y: 195 * (1 - e) + bob,
        rot: baseRots[i] + dir * 11 * (1 - e),
        scale: 0.52 + 0.48 * e,
        opacity: clamp01(raw * 5),
      })
      const sr = seg(t, start + 0.32, start + 0.72)
      const se = E.outBack(sr, 1.9)
      const sb = sr >= 1 ? Math.sin((t - start) * 2.4 + i) * 4 : 0
      cardStickers[i].style.transform = `rotate(${(stickerRots[i] + (1 - se) * 45 + sb).toFixed(2)}deg) scale(${se.toFixed(4)})`
      cardStickers[i].style.opacity = clamp01(sr * 5).toFixed(3)
    })
  }

  function renderS3(t) {
    {
      const p = seg(t, 12.05, 12.62)
      const e = E.outBack(p, 1.15)
      setT(s3.panel, { y: 180 * (1 - e), scale: 0.88 + 0.12 * e, opacity: clamp01(p * 4) })
    }
    s3.ray.style.transform = `rotate(${((t - 12) * 13).toFixed(2)}deg)`
    entrance(s3.kicker, t, 12.32, { fromY: 26, fromS: 0.9, dur: 0.5 })
    {
      const p = seg(t, 12.36, 13.05)
      const e = E.outBack(p, 2.0)
      const bob = p >= 1 ? Math.sin((t - 12.36) * 2.2) * 7 : 0
      setT(s3.icon, { y: bob, rot: -38 * (1 - e), scale: 0.01 + 0.99 * e, opacity: clamp01(p * 5) })
    }
    {
      const p = seg(t, 12.5, 13.2)
      const e = E.outBack(p, 1.12)
      const pulse = p >= 1 ? 1 + Math.sin((t - 13.2) * 2.4) * 0.008 : 1
      setT(s3.word, { y: 125 * (1 - e), scale: (0.72 + 0.28 * e) * pulse, opacity: clamp01(p * 4) })
    }
    entrance(s3.tag, t, 12.92, {
      fromY: 88,
      fromS: 0.55,
      fromRot: -8,
      rot: -1.2,
      dur: 0.62,
      bobAmp: 2,
      bobSpeed: 2.2,
    })
    s3.pills.forEach((pill, i) => {
      entrance(pill, t, 13.16 + i * 0.09, {
        fromY: 30,
        fromS: 0.55,
        fromRot: (i - 1) * 5,
        rot: [-1.5, 1, -1][i],
        dur: 0.48,
        bobAmp: 1.4,
        bobSpeed: 2.0,
        phase: i,
      })
    })
    const stStarts = [12.14, 12.25, 12.37, 12.49, 12.61, 12.73]
    s3.st.forEach((el, i) => {
      entrance(el, t, stStarts[i], {
        fromS: 0.01,
        fromY: -60,
        fromRot: 40,
        rot: s3.stRot[i],
        dur: 0.55,
        bobAmp: 7,
        bobSpeed: 2.2,
        phase: i * 1.1,
      })
    })
    updateBurst(b3, t)
  }

  function renderS4(t) {
    // sheet wrapper
    {
      const p = seg(t, 16.08, 16.78)
      const e = E.outBack(p, 1.15)
      const push = E.inOutCubic(seg(t, 22.5, 24.0))
      let y = 195 * (1 - e)
      let rot = 7 * (1 - e)
      let scale = (0.84 + 0.16 * e) * (1 + 0.022 * push)
      if (t >= 18.73) {
        const dt = t - 18.73
        const decay = Math.exp(-dt * 11)
        y += Math.sin(dt * 44) * decay * 5
        rot += Math.sin(dt * 44) * decay * 0.42
      }
      setT(s4.wrap, { y, rot, scale, opacity: clamp01(p * 4) })
    }
    s4.rail.forEach((tag, i) => {
      entrance(tag, t, 16.55 + i * 0.1, {
        fromY: -34,
        fromS: 0.5,
        fromRot: i === 0 ? -8 : 8,
        rot: i === 0 ? -2 : 2,
        dur: 0.5,
      })
    })
    entrance(s4.kicker, t, 16.28, {
      fromX: -55,
      fromY: 0,
      fromS: 0.6,
      fromRot: -5,
      rot: -1.5,
      dur: 0.5,
      bobAmp: 0,
    })
    entrance(s4.title, t, 16.36, {
      fromX: -75,
      fromY: 0,
      fromS: 0.86,
      fromRot: -2,
      rot: 0,
      dur: 0.62,
      bobAmp: 0,
    })
    {
      const active = t >= 16.75
      const s = active ? 1 + Math.sin((t - 16.75) * 3.0) * 0.04 : 1
      const r = active ? Math.sin((t - 16.75) * 2.2) * 4 : 0
      setT(s4.heart, { rot: r, scale: s, opacity: clamp01(seg(t, 16.4, 16.7) * 4) })
    }
    // typing
    {
      const pTo = seg(t, 16.7, 17.25)
      s4.typedTo.textContent = TO_TEXT.slice(0, Math.round(TO_TEXT.length * pTo))
      const toActive = t >= 16.62 && t < 17.46
      s4.caretTo.style.width = toActive ? '5px' : '0px'
      s4.caretTo.style.opacity = toActive ? (pTo < 1 || Math.floor((t - 16) * 2.6) % 2 === 0 ? '1' : '0.1') : '0'

      const pBody = seg(t, 17.5, 20.8)
      s4.typedBody.textContent = BODY_TEXT.slice(0, Math.round(BODY_TEXT.length * pBody))
      const bodyActive = t >= 17.45 && t < 21.42
      s4.caretBody.style.width = bodyActive ? '4px' : '0px'
      s4.caretBody.style.opacity = bodyActive ? (pBody < 1 || Math.floor((t - 16) * 2.6) % 2 === 0 ? '1' : '0.1') : '0'
    }
    // seal stamp slam
    {
      const p = seg(t, 18.35, 18.77)
      const e = E.outCubic(p)
      const bob = p >= 1 ? Math.sin((t - 18.77) * 2.1) * 1.5 : 0
      setT(s4.seal, {
        y: bob,
        rot: -8 + 24 * (1 - e),
        scale: 2.5 - 1.5 * e,
        opacity: clamp01(p * 6),
      })
    }
    // photo
    entrance(s4.photo, t, 19.35, {
      fromY: -140,
      fromS: 1.24,
      fromRot: 17,
      rot: 6,
      dur: 0.55,
      bobAmp: 2.6,
      bobSpeed: 2.3,
      phase: 0.4,
    })
    // signature
    entrance(s4.sign, t, 20.98, {
      fromX: 46,
      fromY: 0,
      fromS: 0.7,
      fromRot: -9,
      rot: -3,
      dur: 0.5,
      bobAmp: 0,
    })
    // feature cards
    const fStarts = [18.15, 19.15, 20.15]
    s4.f.forEach((el, i) => {
      entrance(el, t, fStarts[i], {
        fromX: 95,
        fromY: 0,
        fromS: 0.76,
        fromRot: 2.5,
        rot: 0,
        dur: 0.56,
        bobAmp: 1.4,
        bobSpeed: 2.0,
        phase: i * 1.2,
      })
    })
  }

  function renderS5(t) {
    entrance(s5.kicker, t, 24.08, {
      fromY: -32,
      fromS: 0.68,
      fromRot: -4,
      rot: -2,
      dur: 0.5,
      bobAmp: 0,
    })
    entrance(s5.title, t, 24.16, {
      fromY: 74,
      fromS: 0.88,
      fromRot: 0,
      rot: 0,
      dur: 0.62,
      bobAmp: 0,
    })
    // sheet
    {
      const p = seg(t, 24.24, 24.86)
      const e = E.outBack(p, 1.25)
      let y = 155 * (1 - e)
      let rot = -1.5 + 9 * (1 - e)
      let sx = 0.72 + 0.28 * e
      let sy = 0.72 + 0.28 * e
      if (t >= 25.2) {
        const dt = t - 25.2
        const decay = Math.exp(-dt * 10)
        y += Math.sin(dt * 46) * decay * 9
        sx *= 1 + Math.sin(dt * 40) * decay * 0.022
        sy *= 1 - Math.sin(dt * 40) * decay * 0.022
      }
      s5.sheet.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(3)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`
      s5.sheet.style.opacity = clamp01(p * 4).toFixed(3)
    }
    // cursor
    {
      const START = [742, 596]
      const TARGET = [365, 846]
      const pm = seg(t, 24.55, 25.14)
      const em = E.outCubic(pm)
      const x = lerp(START[0], TARGET[0], em)
      const y = lerp(START[1], TARGET[1], em) - Math.sin(em * Math.PI) * 28
      const vis = clamp01(seg(t, 24.42, 24.5)) * (1 - seg(t, 25.42, 25.66))
      const press = t >= 25.14 && t < 25.38 ? 0.86 : 1
      s5.cursor.style.opacity = vis.toFixed(3)
      s5.cursor.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(-6deg) scale(${press})`
      const pPress = clamp01((t - 25.14) / 0.08) * (1 - seg(t, 25.36, 25.48))
      s5.btn.style.transform = `translate3d(${(4 * pPress).toFixed(2)}px, ${(4 * pPress).toFixed(2)}px, 0)`
      s5.btn.style.boxShadow = `${(7 - 4 * pPress).toFixed(2)}px ${(7 - 4 * pPress).toFixed(2)}px 0 #17141C`
    }
    // burst bars
    {
      const p = seg(t, 25.2, 25.8)
      const e = E.outCubic(p)
      s5.burst.forEach((bar, i) => {
        const angle = i * 45
        const dist = 96 * e
        const op = p > 0 && p < 1 ? 1 - Math.pow(p, 2.6) : 0
        bar.style.opacity = op.toFixed(3)
        bar.style.transform = `rotate(${angle}deg) translateY(${-dist.toFixed(1)}px) scale(${(0.45 + 0.75 * p).toFixed(3)})`
      })
    }
    entrance(s5.sealed, t, 25.28, {
      fromY: 22,
      fromS: 0.2,
      fromRot: 28,
      rot: -10,
      dur: 0.58,
      bobAmp: 2.4,
      bobSpeed: 2.4,
    })
    // delivery card
    entrance(s5.card, t, 24.7, {
      fromX: 180,
      fromY: 24,
      fromS: 0.8,
      fromRot: 5,
      rot: 0,
      dur: 0.68,
      bobAmp: 0,
    })
    entrance(s5.row1, t, 25.34, {
      fromX: 105,
      fromY: 0,
      fromS: 0.82,
      fromRot: 1.5,
      rot: 0,
      dur: 0.54,
      bobAmp: 0,
    })
    entrance(s5.row2, t, 25.68, {
      fromX: 105,
      fromY: 0,
      fromS: 0.82,
      fromRot: 1.5,
      rot: 0,
      dur: 0.54,
      bobAmp: 0,
    })
    s5.badges.forEach((badge, i) => {
      entrance(badge, t, 25.98 + i * 0.08, {
        fromY: 28,
        fromS: 0.5,
        fromRot: (i - 1) * 5,
        rot: [-1.5, 1, -1][i],
        dur: 0.46,
        bobAmp: 1.2,
        bobSpeed: 2.0,
        phase: i,
      })
    })
    // paper plane
    {
      const p = E.inOutCubic(seg(t, 24.8, 27.0))
      setT(s5.plane, {
        x: lerp(-80, 22, p) + Math.sin((t - 24) * 2.7) * 12,
        y: Math.sin((t - 24) * 2.1) * 11,
        rot: -9 + Math.sin((t - 24) * 2.4) * 5,
        scale: 1,
        opacity: clamp01(seg(t, 24.42, 24.72)),
      })
    }
    const stStarts = [24.16, 24.3]
    s5.st.forEach((el, i) => {
      entrance(el, t, stStarts[i], {
        fromS: 0.01,
        fromY: -60,
        fromRot: 40,
        rot: s5.stRot[i],
        dur: 0.55,
        bobAmp: 6,
        bobSpeed: 2.2,
        phase: i * 1.2,
      })
    })
    updateBurst(b5, t)
  }

  function renderS6(t) {
    const u = t - 28
    const IDLE = 2.0
    const LID_END = 0.9
    const SLOW_N = 11
    const JUMP_TO = 76
    let idx
    if (u < IDLE) {
      idx = Math.min(SLOW_N - 1, Math.floor((u / IDLE) * SLOW_N))
    } else if (u < IDLE + LID_END) {
      idx = SLOW_N + Math.floor((u - IDLE) * 30)
    } else {
      idx = Math.min(GIFT_COUNT - 1, JUMP_TO + Math.floor((u - IDLE - LID_END) * 30))
    }
    const src = giftImgs[idx].src
    if (giftFrame.src !== src) giftFrame.src = src

    // caption
    {
      const pin = seg(t, 28.12, 28.62)
      const ein = E.outBack(pin, 1.4)
      const pout = seg(t, 31.28, 31.66)
      const eout = E.inCubic(pout)
      setT(s6.caption, {
        y: -48 * (1 - ein) - 32 * eout,
        scale: (0.68 + 0.32 * ein) * (1 - 0.1 * eout),
        opacity: clamp01(pin * 5) * (1 - eout),
      })
    }
    // sticky note
    entrance(s6.note, t, 32.0, {
      fromY: 32,
      fromS: 0.38,
      fromRot: 17,
      rot: 4,
      dur: 0.6,
      bobAmp: 2.6,
      bobSpeed: 2.2,
      phase: 0.4,
    })
    updateBurst(b6, t)
  }

  function renderS7(t) {
    entrance(s7.kicker, t, 36.22, {
      fromY: -42,
      fromS: 0.68,
      fromRot: 3,
      rot: 0,
      dur: 0.5,
      bobAmp: 0,
    })
    {
      const p = seg(t, 36.32, 37.0)
      const e = E.outBack(p, 1.85)
      const bob = p >= 1 ? Math.sin((t - 36.32) * 2.2) * 6 : 0
      setT(s7.icon, { y: bob, rot: -36 * (1 - e), scale: 0.01 + 0.99 * e, opacity: clamp01(p * 5) })
    }
    {
      const p = seg(t, 36.44, 37.16)
      const e = E.outBack(p, 1.12)
      const pulse = p >= 1 ? 1 + Math.sin((t - 37.16) * 2.4) * 0.007 : 1
      setT(s7.word, { y: 132 * (1 - e), scale: (0.76 + 0.24 * e) * pulse, opacity: clamp01(p * 4) })
    }
    entrance(s7.tag, t, 36.78, {
      fromY: 42,
      fromS: 0.9,
      fromRot: 0,
      rot: 0,
      dur: 0.55,
      bobAmp: 0,
    })
    {
      const p = seg(t, 37.02, 37.68)
      const e = E.outBack(p, 1.5)
      const pulse = p >= 1 ? 1 + Math.sin((t - 37.68) * 3.0) * 0.014 : 1
      setT(s7.cta, {
        y: 92 * (1 - e),
        rot: -4 * (1 - e),
        scale: (0.45 + 0.55 * e) * pulse,
        opacity: clamp01(p * 5),
      })
    }
    entrance(s7.hand, t, 37.2, {
      fromY: 14,
      fromS: 0.35,
      fromRot: 12,
      rot: 5,
      dur: 0.52,
      bobAmp: 3.4,
      bobSpeed: 2.4,
    })
    entrance(s7.fine, t, 37.42, {
      fromY: 26,
      fromS: 1,
      fromRot: 0,
      rot: 0,
      dur: 0.55,
      bobAmp: 0,
    })
    const stStarts = [36.12, 36.24, 36.36, 36.48, 36.6, 36.72]
    s7.st.forEach((el, i) => {
      entrance(el, t, stStarts[i], {
        fromS: 0.01,
        fromY: -60,
        fromRot: 40,
        rot: s7.stRot[i],
        dur: 0.56,
        bobAmp: 7,
        bobSpeed: 2.1,
        phase: i * 1.2,
      })
    })
    updateBurst(b7, t)
    updateDrizzle(d7, t - 36)
  }

  // ================= GLOBAL LAYERS =================
  const chipWindows = [
    [4.5, 11.8],
    [16.45, 35.7],
  ]
  function updateChip(t) {
    let win = null
    for (const w of chipWindows) if (t >= w[0] && t < w[1]) win = w
    if (!win) {
      brandChip.classList.remove('on')
      return
    }
    brandChip.classList.add('on')
    const p = seg(t, win[0], win[0] + 0.46)
    const e = E.outBack(p, 1.6)
    setT(brandChip, { scale: 0.62 + 0.38 * e, opacity: clamp01(p * 5) })
  }

  const wipes = [
    { c: 4, color: '#FFD34E', stripe: '#FF5A4A' },
    { c: 12, color: '#2F55E8', stripe: '#FFD34E' },
    { c: 16, color: '#FF5A4A', stripe: '#FFD34E' },
    { c: 24, color: '#FFD34E', stripe: '#2F55E8' },
    { c: 28, color: '#FFF7E8', stripe: '#FF5A4A' },
    { c: 36, color: '#FFD34E', stripe: '#2F55E8' },
  ]
  function updateWipe(t) {
    let active = null
    for (const w of wipes) if (Math.abs(t - w.c) < 0.36) active = w
    if (!active) {
      wipe.classList.remove('on')
      return
    }
    wipe.classList.add('on')
    const p = clamp01((t - (active.c - 0.36)) / 0.72)
    const e = E.inOutCubic(p)
    const x = lerp(-122, 122, e)
    wipePanel.style.background = active.color
    wipeStripe.style.background = active.stripe
    wipePanel.style.transform = `translate3d(${x.toFixed(2)}%, 0, 0) skewX(-7deg)`
  }

  const sceneDefs = [
    { el: scenes.sc1, a: 0, b: 4, fn: renderS1 },
    { el: scenes.sc2, a: 4, b: 12, fn: renderS2 },
    { el: scenes.sc3, a: 12, b: 16, fn: renderS3 },
    { el: scenes.sc4, a: 16, b: 24, fn: renderS4 },
    { el: scenes.sc5, a: 24, b: 28, fn: renderS5 },
    { el: scenes.sc6, a: 28, b: 36, fn: renderS6 },
    { el: scenes.sc7, a: 36, b: 40, fn: renderS7 },
  ]

  let active = -1
  function seek(t) {
    const time = Math.max(0, Math.min(DURATION - 0.001, t))
    let idx = sceneDefs.findIndex((s) => time >= s.a && time < s.b)
    if (idx < 0) idx = sceneDefs.length - 1
    if (idx !== active) {
      sceneDefs.forEach((s, i) => s.el.classList.toggle('on', i === idx))
      active = idx
    }
    sceneDefs[idx].fn(time)
    updateChip(time)
    updateWipe(time)
  }

  window.__film = {
    duration: DURATION,
    fps: 30,
    seek,
    currentFrameSrc: () => giftFrame.currentSrc || giftFrame.src,
  }

  // Initial state + readiness (fonts + first gift frame).
  sceneDefs.forEach((s, i) => s.el.classList.toggle('on', i === 0))
  active = 0
  seek(0)

  const firstFrame = new Promise((resolve) => {
    if (giftImgs[0].complete) resolve()
    else {
      giftImgs[0].onload = resolve
      giftImgs[0].onerror = resolve
    }
  })
  Promise.all([document.fonts.ready, firstFrame]).then(() => {
    seek(0)
    window.__filmReady = true
  })
})()
