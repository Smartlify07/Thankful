import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Thankful launch film — original music + SFX bed (40.0s, 120 BPM, C major)
const SR = 44100
const DUR = 40
const N = SR * DUR
const TAU = Math.PI * 2
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12)

const music = { L: new Float64Array(N), R: new Float64Array(N) }
const sfx = { L: new Float64Array(N), R: new Float64Array(N) }

let nseed = 1234567
function noise() {
  nseed = (Math.imul(nseed, 1664525) + 1013904223) >>> 0
  return (nseed / 4294967296) * 2 - 1
}
function panGains(pan) {
  const p = Math.max(-1, Math.min(1, pan))
  const a = ((p + 1) * Math.PI) / 4
  return [Math.cos(a), Math.sin(a)]
}
function addSample(out, i, v, gl, gr) {
  if (i < 0 || i >= N) return
  out.L[i] += v * gl
  out.R[i] += v * gr
}

function pluck(out, t0, note, amp = 0.1, pan = 0, decay = 0.18, dur = 1.1) {
  const f = midi(note)
  const w = TAU * f
  const i0 = Math.floor(t0 * SR)
  const len = Math.floor(dur * SR)
  const [gl, gr] = panGains(pan)
  for (let k = 0; k < len; k += 1) {
    const t = k / SR
    const a = 1 - Math.exp(-t / 0.003)
    const v =
      a *
      (Math.sin(w * t) * Math.exp(-t / decay) +
        0.3 * Math.sin(3.93 * w * t) * Math.exp(-t / (decay * 0.3)) +
        0.1 * Math.sin(9.2 * w * t) * Math.exp(-t / (decay * 0.14)))
    addSample(out, i0 + k, v * amp, gl, gr)
  }
}

function glock(out, t0, note, amp = 0.09, pan = 0, decay = 0.65) {
  const f = midi(note)
  const w = TAU * f
  const i0 = Math.floor(t0 * SR)
  const len = Math.floor(Math.min(2.6, decay * 4.2) * SR)
  const [gl, gr] = panGains(pan)
  for (let k = 0; k < len; k += 1) {
    const t = k / SR
    const a = 1 - Math.exp(-t / 0.002)
    const v =
      a *
      (Math.sin(w * t) * Math.exp(-t / decay) +
        0.4 * Math.sin(2.76 * w * t) * Math.exp(-t / (decay * 0.38)) +
        0.18 * Math.sin(5.4 * w * t) * Math.exp(-t / (decay * 0.18)))
    addSample(out, i0 + k, v * amp, gl, gr)
  }
}

function bass(out, t0, note, dur = 0.4, amp = 0.24) {
  const f = midi(note)
  const w = TAU * f
  const i0 = Math.floor(t0 * SR)
  const len = Math.floor(dur * SR)
  for (let k = 0; k < len; k += 1) {
    const t = k / SR
    const a = Math.min(1, t / 0.012)
    const rel = Math.min(1, (dur - t) / 0.045)
    const env = a * (0.62 + 0.38 * Math.exp(-t / 0.16)) * rel
    const v = (Math.tanh(1.7 * Math.sin(w * t)) * 0.8 + 0.34 * Math.sin(w * t)) * env
    addSample(out, i0 + k, v * amp, 0.707, 0.707)
  }
}

function pad(out, t0, notes, dur = 2.1, amp = 0.014) {
  const i0 = Math.floor(t0 * SR)
  const len = Math.floor(dur * SR)
  for (const note of notes) {
    const f = midi(note)
    const wL = TAU * f * 0.9982
    const wR = TAU * f * 1.0018
    for (let k = 0; k < len; k += 1) {
      const t = k / SR
      const env = Math.min(1, t / 0.26) * Math.min(1, (dur - t) / 0.32)
      const trem = 0.86 + 0.14 * Math.sin(TAU * 0.31 * t + note)
      const vl =
        (Math.sin(wL * t) + 0.28 * Math.sin(2 * wL * t) + 0.1 * Math.sin(3 * wL * t)) * env * trem
      const vr =
        (Math.sin(wR * t) + 0.28 * Math.sin(2 * wR * t) + 0.1 * Math.sin(3 * wR * t)) * env * trem
      addSample(out, i0 + k, vl * amp, 0.75, 0.45)
      addSample(out, i0 + k, vr * amp, 0.45, 0.75)
    }
  }
}

function stab(out, t0, notes, dur = 0.36, amp = 0.034, pan = 0) {
  const i0 = Math.floor(t0 * SR)
  const len = Math.floor(dur * SR)
  const [gl, gr] = panGains(pan)
  for (const note of notes) {
    const f = midi(note)
    const w = TAU * f
    for (let k = 0; k < len; k += 1) {
      const t = k / SR
      const env = Math.min(1, t / 0.012) * Math.exp(-t / (dur * 0.55)) * Math.min(1, (dur - t) / 0.04)
      const v = (Math.sin(w * t) + 0.36 * Math.sin(2 * w * t) + 0.2 * Math.sin(3 * w * t)) * env
      addSample(out, i0 + k, v * amp, gl, gr)
    }
  }
}

function kick(out, t0, amp = 0.48) {
  const i0 = Math.floor(t0 * SR)
  const len = Math.floor(0.45 * SR)
  for (let k = 0; k < len; k += 1) {
    const t = k / SR
    const phase = TAU * (47 * t + 118 * 0.036 * (1 - Math.exp(-t / 0.036)))
    const env = Math.exp(-t / 0.15)
    const click = noise() * Math.exp(-t / 0.004) * 0.18
    addSample(out, i0 + k, (Math.sin(phase) * env + click) * amp, 0.707, 0.707)
  }
}

function svfBandNoise(t, buf) {
  // Simple state-variable bandpass driven by noise samples; buf holds x1/x2/band state.
  const x = noise()
  buf.low += 0.18 * buf.band
  const high = x - buf.low - 0.7 * buf.band
  buf.band += 0.18 * high
  return buf.band
}

function clap(out, t0, amp = 0.2, pan = 0.1) {
  const i0 = Math.floor(t0 * SR)
  const len = Math.floor(0.3 * SR)
  const [gl, gr] = panGains(pan)
  const st = { low: 0, band: 0 }
  for (let k = 0; k < len; k += 1) {
    const t = k / SR
    let env = 0
    for (const b of [0, 0.011, 0.023]) {
      if (t >= b) env += Math.exp(-(t - b) / 0.006) * 0.7
    }
    if (t >= 0.03) env += Math.exp(-(t - 0.03) / 0.075)
    const v = svfBandNoise(t, st) * env
    addSample(out, i0 + k, v * amp, gl, gr)
  }
}

function snap(out, t0, amp = 0.15, pan = -0.1) {
  const i0 = Math.floor(t0 * SR)
  const len = Math.floor(0.12 * SR)
  const [gl, gr] = panGains(pan)
  const st = { low: 0, band: 0 }
  for (let k = 0; k < len; k += 1) {
    const t = k / SR
    const env = Math.exp(-t / 0.018)
    const v = svfBandNoise(t, st) * env + Math.sin(TAU * 1900 * t) * Math.exp(-t / 0.008) * 0.3
    addSample(out, i0 + k, v * amp, gl, gr)
  }
}

function hat(out, t0, amp = 0.055, open = false, pan = 0.25) {
  const i0 = Math.floor(t0 * SR)
  const len = Math.floor((open ? 0.5 : 0.13) * SR)
  const [gl, gr] = panGains(pan)
  let prev = 0
  for (let k = 0; k < len; k += 1) {
    const t = k / SR
    const n = noise()
    const hp = n - prev
    prev = n
    const env = Math.exp(-t / (open ? 0.13 : 0.025)) * Math.min(1, t / 0.002)
    addSample(out, i0 + k, hp * env * amp, gl, gr)
  }
}

function shaker(out, t0, amp = 0.045, pan = -0.28) {
  const i0 = Math.floor(t0 * SR)
  const len = Math.floor(0.11 * SR)
  const [gl, gr] = panGains(pan)
  let prev = 0
  for (let k = 0; k < len; k += 1) {
    const t = k / SR
    const n = noise()
    const hp = n - prev
    prev = n
    const env = Math.min(1, t / 0.007) * Math.exp(-t / 0.032)
    addSample(out, i0 + k, hp * env * amp, gl, gr)
  }
}

function wood(out, t0, amp = 0.07, freq = 1250, pan = 0.1) {
  const i0 = Math.floor(t0 * SR)
  const len = Math.floor(0.09 * SR)
  const [gl, gr] = panGains(pan)
  for (let k = 0; k < len; k += 1) {
    const t = k / SR
    const env = Math.exp(-t / 0.018) * Math.min(1, t / 0.0015)
    const v = Math.sin(TAU * freq * t) * 0.7 + Math.sin(TAU * freq * 2.4 * t) * 0.25 + noise() * Math.exp(-t / 0.004) * 0.3
    addSample(out, i0 + k, v * env * amp, gl, gr)
  }
}

function popSfx(out, t0, amp = 0.22, f0 = 420, f1 = 920, dur = 0.14) {
  const i0 = Math.floor(t0 * SR)
  const len = Math.floor(dur * SR)
  let ph = 0
  for (let k = 0; k < len; k += 1) {
    const t = k / SR
    const p = t / dur
    const f = f0 + (f1 - f0) * Math.min(1, p * 2.2)
    ph += (TAU * f) / SR
    const env = Math.exp(-t / (dur * 0.36)) * Math.min(1, t / 0.002)
    const v = Math.sin(ph) * env + noise() * Math.exp(-t / 0.004) * 0.2
    addSample(out, i0 + k, v * amp, 0.707, 0.707)
  }
}

function thump(out, t0, amp = 0.36) {
  const i0 = Math.floor(t0 * SR)
  const len = Math.floor(0.42 * SR)
  const st = { low: 0, band: 0 }
  for (let k = 0; k < len; k += 1) {
    const t = k / SR
    const env = Math.exp(-t / 0.11)
    const v = Math.sin(TAU * (52 * t + 30 * 0.04 * (1 - Math.exp(-t / 0.04)))) * env + svfBandNoise(t, st) * 0.25 * env
    addSample(out, i0 + k, v * amp, 0.707, 0.707)
  }
}

function whoosh(out, t0, dur = 0.7, amp = 0.2, dir = 0) {
  const i0 = Math.floor(t0 * SR)
  const len = Math.floor(dur * SR)
  const stL = { low: 0, band: 0 }
  const stR = { low: 0, band: 0 }
  for (let k = 0; k < len; k += 1) {
    const t = k / SR
    const p = t / dur
    const env = Math.pow(Math.sin(Math.PI * p), 1.7)
    const sweep = 300 + 2400 * Math.pow(Math.sin(Math.PI * p), 2)
    const cutoff = Math.min(0.95, 0.05 + sweep / 14000)
    const xL = noise()
    const xR = noise()
    stL.low += cutoff * stL.band
    const hL = xL - stL.low - 0.55 * stL.band
    stL.band += cutoff * hL
    stR.low += cutoff * stR.band
    const hR = xR - stR.low - 0.55 * stR.band
    stR.band += cutoff * hR
    const pan = dir === 0 ? (p * 2 - 1) * 0.55 : dir * 0.55
    const [gl, gr] = panGains(pan)
    addSample(out, i0 + k, stL.band * env * amp, gl, gr)
    addSample(out, i0 + k, stR.band * env * amp, gl, gr)
  }
}

function riser(out, t0, dur = 1.0, amp = 0.11) {
  const i0 = Math.floor(t0 * SR)
  const len = Math.floor(dur * SR)
  const stL = { low: 0, band: 0 }
  const stR = { low: 0, band: 0 }
  let ph = 0
  for (let k = 0; k < len; k += 1) {
    const t = k / SR
    const p = t / dur
    const env = p * p
    const cutoff = 0.08 + 0.55 * p * p
    stL.low += cutoff * stL.band
    stL.band += cutoff * (noise() - stL.low - 0.45 * stL.band)
    stR.low += cutoff * stR.band
    stR.band += cutoff * (noise() - stR.low - 0.45 * stR.band)
    ph += (TAU * (220 + 540 * p * p)) / SR
    addSample(out, i0 + k, stL.band * env * amp + Math.sin(ph) * env * amp * 0.16, 0.707, 0.707)
    addSample(out, i0 + k, stR.band * env * amp, 0.4, 0.9)
  }
}

function chordHit(out, t0, notes, dur = 0.5, amp = 0.038) {
  for (let i = 0; i < notes.length; i += 1) {
    stab(out, t0, [notes[i]], dur, amp, i % 2 === 0 ? -0.25 : 0.25)
  }
}

function sparkleRun(out, t0, notes, step = 0.045, amp = 0.07, pan = 0.25) {
  notes.forEach((n, i) => glock(out, t0 + i * step, n, amp, pan * (i % 2 === 0 ? 1 : -1), 0.52))
}

// ---------- harmony ----------
const CH = {
  C: { bass: 36, pad: [48, 55, 64, 71], arp: [60, 64, 67, 71, 72, 71, 67, 64], glock: [76, 79, 84, 83], stab: [60, 64, 67, 71, 74] },
  G: { bass: 35, pad: [47, 55, 62, 67, 71], arp: [59, 62, 67, 71, 74, 71, 67, 62], glock: [86, 83, 79, 81], stab: [59, 62, 67, 71, 74] },
  Am: { bass: 33, pad: [45, 52, 60, 67, 71], arp: [57, 60, 64, 67, 72, 71, 67, 64], glock: [84, 88, 86, 84], stab: [57, 60, 64, 67, 72] },
  F: { bass: 41, pad: [41, 48, 57, 64, 67], arp: [53, 57, 60, 64, 69, 67, 64, 60], glock: [81, 84, 88, 86], stab: [57, 60, 64, 67, 72] },
  Cend: { bass: 36, pad: [48, 55, 62, 64, 67, 71, 74], arp: [60, 64, 67, 72, 74, 76, 79, 84], glock: [84, 88, 91, 95], stab: [60, 64, 67, 71, 74, 79] },
}
const PROG = ['C', 'G', 'C', 'G', 'Am', 'F', 'F', 'G', 'C', 'G', 'Am', 'F', 'F', 'G', 'C', 'G', 'Am', 'F', 'F', 'Cend']

const BAR = 2.0
const beat = 0.5

// ---------- arrangement ----------
for (let b = 0; b < 20; b += 1) {
  const t0 = b * BAR
  const ch = CH[PROG[b]]
  const section =
    b < 2 ? 'hook' : b < 6 ? 'grooveA' : b < 8 ? 'reveal' : b < 12 ? 'write' : b < 14 ? 'send' : b === 14 ? 'lift' : b < 18 ? 'gift' : 'end'

  // Pad bed
  const padAmp = section === 'lift' ? 0.023 : section === 'end' ? 0.021 : section === 'hook' ? 0.015 : 0.014
  pad(music, t0, ch.pad, 2.12, padAmp)

  // Arp
  if (section === 'hook') {
    ;[0, 0.5, 1.0, 1.5].forEach((bt, i) => pluck(music, t0 + bt, ch.arp[i * 2], 0.105, i % 2 === 0 ? -0.22 : 0.22, 0.22, 1.2))
  } else if (section === 'write') {
    ;[0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75].forEach((bt, i) => pluck(music, t0 + bt + (i % 2 ? 0.02 : 0), ch.arp[i], 0.072, i % 2 === 0 ? -0.28 : 0.28, 0.17, 0.9))
  } else if (section === 'lift') {
    ;[0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75].forEach((bt, i) => {
      if (bt >= 1.25) return
      pluck(music, t0 + bt, ch.arp[(i + 4) % 8], 0.075, i % 2 === 0 ? -0.3 : 0.3, 0.2, 1.0)
    })
  } else if (section === 'end' && b === 19) {
    ;[60, 64, 67, 72, 74, 76, 79, 84].forEach((n, i) => {
      if (i < 7) pluck(music, t0 + i * 0.12, n, 0.09 - i * 0.005, i % 2 === 0 ? -0.25 : 0.25, 0.3, 1.4)
    })
  } else {
    ;[0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75].forEach((bt, i) => pluck(music, t0 + bt + (i % 2 ? 0.022 : 0), ch.arp[i], 0.088, i % 2 === 0 ? -0.26 : 0.26, 0.18, 1.0))
  }

  // Bass
  if (section === 'hook') {
    bass(music, t0, ch.bass, 0.88, 0.22)
    bass(music, t0 + 1.0, ch.bass + 7, 0.42, 0.2)
    bass(music, t0 + 1.75, ch.bass + 12, 0.18, 0.16)
  } else if (section === 'write') {
    bass(music, t0, ch.bass, 0.86, 0.22)
    bass(music, t0 + 0.75, ch.bass, 0.18, 0.16)
    bass(music, t0 + 1.0, ch.bass + 7, 0.38, 0.2)
    bass(music, t0 + 1.5, ch.bass, 0.2, 0.16)
    bass(music, t0 + 1.75, ch.bass + 12, 0.18, 0.15)
  } else if (section === 'lift') {
    bass(music, t0, ch.bass, 1.2, 0.26)
    bass(music, t0 + 1.25, ch.bass, 0.3, 0.2)
    bass(music, t0 + 1.6, ch.bass + 12, 0.28, 0.2)
  } else if (section === 'end' && b === 19) {
    bass(music, t0, ch.bass, 1.7, 0.28)
    bass(music, t0 + 1.5, ch.bass + 7, 0.32, 0.18)
  } else {
    bass(music, t0, ch.bass, 0.44, 0.25)
    bass(music, t0 + 0.75, ch.bass, 0.2, 0.19)
    bass(music, t0 + 1.0, ch.bass + 7, 0.4, 0.22)
    bass(music, t0 + 1.5, ch.bass, 0.2, 0.18)
    bass(music, t0 + 1.75, ch.bass + 12, 0.18, 0.17)
  }

  // Drums
  const addGrooveDrums = (energy = 1) => {
    ;[0, 0.75, 1.0, 1.75].forEach((bt, i) => kick(music, t0 + bt, [0.47, 0.32, 0.44, 0.28][i] * energy))
    ;[0.5, 1.5].forEach((bt) => {
      clap(music, t0 + bt, 0.2 * energy, 0.08)
      snap(music, t0 + bt, 0.1 * energy, -0.12)
    })
    for (let i = 0; i < 8; i += 1) {
      const sw = i % 2 === 1 ? 0.024 : 0
      shaker(music, t0 + i * 0.25 + sw, (i % 2 === 0 ? 0.036 : 0.056) * energy, -0.3)
    }
    hat(music, t0 + 0.25, 0.05 * energy, false, 0.28)
    hat(music, t0 + 0.75, 0.055 * energy, false, 0.28)
    hat(music, t0 + 1.25, 0.052 * energy, true, 0.28)
  }

  if (section === 'hook') {
    kick(music, t0, 0.42)
    kick(music, t0 + 1.0, 0.36)
    if (b === 1) {
      snap(music, t0 + 0.5, 0.14, -0.1)
      snap(music, t0 + 1.5, 0.14, -0.1)
      for (let i = 0; i < 4; i += 1) shaker(music, t0 + i * 0.5, 0.03, -0.3)
    }
  } else if (section === 'grooveA') {
    addGrooveDrums(1)
  } else if (section === 'reveal') {
    addGrooveDrums(1.05)
    chordHit(music, t0, ch.stab, 0.42, 0.034)
    chordHit(music, t0 + 1.0, ch.stab, 0.3, 0.028)
    if (b === 6) {
      ;[0.25, 0.75, 1.25, 1.75].forEach((bt, i) => glock(music, t0 + bt, [84, 88, 91, 96][i], 0.06, 0.25, 0.55))
    }
  } else if (section === 'write') {
    kick(music, t0, 0.42)
    kick(music, t0 + 1.0, 0.38)
    kick(music, t0 + 1.75, 0.24)
    ;[0.5, 1.5].forEach((bt) => snap(music, t0 + bt, 0.13, -0.1))
    for (let i = 0; i < 8; i += 1) {
      const sw = i % 2 === 1 ? 0.022 : 0
      shaker(music, t0 + i * 0.25 + sw, (i % 2 === 0 ? 0.03 : 0.045), -0.3)
    }
  } else if (section === 'send') {
    addGrooveDrums(1.02)
    chordHit(music, t0, ch.stab, 0.28, 0.03)
  } else if (section === 'lift') {
    kick(music, t0, 0.42)
    kick(music, t0 + 0.75, 0.28)
    shaker(music, t0, 0.035, -0.3)
    shaker(music, t0 + 0.5, 0.04, -0.3)
    shaker(music, t0 + 1.0, 0.05, -0.3)
    for (let i = 0; i < 8; i += 1) hat(music, t0 + 1.25 + i * 0.094, 0.024 + i * 0.005, false, 0.2)
    riser(music, t0 + 0.95, 1.05, 0.085)
  } else if (section === 'gift') {
    addGrooveDrums(1.06)
    if (b === 15) {
      // drop accent at 30.0s
      chordHit(music, t0, [60, 64, 67, 71, 74, 79], 0.75, 0.042)
      glock(music, t0, 96, 0.075, 0.3, 0.9)
      glock(music, t0 + 0.25, 91, 0.065, -0.3, 0.8)
      for (let i = 0; i < 7; i += 1) glock(music, t0 + 0.33 + i * 0.075, [79, 83, 86, 91, 95, 98, 103][i], 0.058, i % 2 ? 0.35 : -0.35, 0.45)
    }
    if (b === 17) {
      for (let i = 0; i < 7; i += 1) hat(music, t0 + 1.5 + i * 0.068, 0.04 + i * 0.004, false, 0.2)
    }
  } else if (section === 'end') {
    if (b === 18) {
      addGrooveDrums(1.02)
      chordHit(music, t0, ch.stab, 0.5, 0.036)
    } else {
      kick(music, t0, 0.52)
      clap(music, t0, 0.2, 0.08)
      chordHit(music, t0, ch.stab, 1.4, 0.04)
      glock(music, t0, 96, 0.09, 0.3, 1.1)
      glock(music, t0 + 0.14, 91, 0.075, -0.3, 1.0)
      glock(music, t0 + 0.28, 88, 0.07, 0.2, 0.9)
      glock(music, t0 + 0.42, 84, 0.065, -0.2, 0.9)
      snap(music, t0 + 0.5, 0.14, -0.1)
      bass(music, t0 + 0.75, 43, 0.3, 0.16)
    }
  }

  // Glock melody
  if (section === 'hook') {
    ;[[0, 76], [0.75, 79], [1.25, 84]].forEach(([bt, n], i) => glock(music, t0 + bt, n, 0.065, i % 2 ? -0.22 : 0.22, 0.7))
  } else if (section === 'grooveA' || section === 'reveal' || section === 'send') {
    ;[0, 0.5, 1.0, 1.25].forEach((bt, i) => glock(music, t0 + bt, ch.glock[i], 0.092 - i * 0.006, i % 2 ? -0.22 : 0.22, 0.64))
    if (section === 'reveal' && b === 7) glock(music, t0 + 1.75, ch.glock[0] + 12, 0.07, 0.3, 0.5)
  } else if (section === 'write') {
    ;[[0, 0], [0.75, 1], [1.25, 2], [1.75, 3]].forEach(([bt, idx], i) => glock(music, t0 + bt, ch.glock[idx], 0.07, i % 2 ? -0.25 : 0.25, 0.62))
  } else if (section === 'lift') {
    glock(music, t0 + 0.25, ch.glock[0], 0.075, 0.24, 0.7)
    glock(music, t0 + 0.75, ch.glock[1], 0.07, -0.24, 0.7)
    glock(music, t0 + 1.25, ch.glock[2], 0.07, 0.24, 0.7)
  } else if (section === 'gift') {
    ;[[0, 0], [0.25, 1], [0.5, 2], [0.75, 3], [1.25, 2], [1.5, 1]].forEach(([bt, idx], i) => glock(music, t0 + bt, ch.glock[idx], 0.085 - i * 0.004, i % 2 ? -0.25 : 0.25, 0.6))
  } else if (section === 'end' && b === 18) {
    ;[[0, 0], [0.5, 1], [1.0, 2], [1.25, 3], [1.75, 2]].forEach(([bt, idx], i) => glock(music, t0 + bt, ch.glock[idx], 0.085, i % 2 ? -0.24 : 0.24, 0.66))
  }
}

// typing ticks in write scene (during body typing)
for (let i = 0; i < 54; i += 1) {
  const t = 17.52 + i * (3.24 / 54)
  const f = 950 + ((i * 37) % 5) * 140
  wood(sfx, t, 0.028 + (i % 3) * 0.006, f, i % 2 === 0 ? -0.32 : 0.25)
}

// ---------- SFX timeline (film synced) ----------
// cold open
whoosh(sfx, -0.15, 0.85, 0.11, 0)
popSfx(sfx, 0.96, 0.16, 480, 980, 0.14)
whoosh(sfx, 1.66, 0.35, 0.12, 0)
thump(sfx, 1.75, 0.15)
sparkleRun(sfx, 2.06, [84, 88, 91, 96], 0.045, 0.075)

// scene wipes
;[4, 12, 16, 24, 28, 36].forEach((c, i) => {
  whoosh(sfx, c - 0.42, 0.84, 0.19, i % 2 === 0 ? 1 : -1)
  thump(sfx, c, 0.17)
})

// scene 2 card landings
;[4.3, 5.85, 7.4, 8.95].forEach((t, i) => {
  thump(sfx, t + 0.06, 0.22)
  popSfx(sfx, t + 0.12, 0.12, 360 + i * 55, 760 + i * 70, 0.13)
  if (i > 0) sparkleRun(sfx, t + 0.34, [[84, 88, 91], [79, 84, 86], [81, 84, 88]][i - 1], 0.04, 0.045)
})

// reveal
sparkleRun(sfx, 12.3, [79, 84, 88, 91, 96, 100], 0.046, 0.085)
thump(sfx, 12.5, 0.24)
popSfx(sfx, 12.52, 0.14, 300, 650, 0.2)

// write
whoosh(sfx, 16.05, 0.55, 0.13, 0)
;[18.15, 19.15, 20.15].forEach((t, i) => popSfx(sfx, t + 0.05, 0.13, 380 + i * 60, 800 + i * 80, 0.13))
thump(sfx, 18.74, 0.34)
whoosh(sfx, 19.3, 0.4, 0.09, -1)
popSfx(sfx, 19.77, 0.13, 460, 900, 0.12)
sparkleRun(sfx, 21.0, [79, 84, 88], 0.05, 0.055)

// send
whoosh(sfx, 24.2, 0.55, 0.11, 0)
popSfx(sfx, 25.15, 0.17, 520, 1080, 0.1)
popSfx(sfx, 25.22, 0.24, 300, 920, 0.24)
chordHit(sfx, 25.24, [72, 76, 79, 84], 0.65, 0.042)
sparkleRun(sfx, 25.34, [84, 88, 91, 96, 91, 96, 100], 0.05, 0.07)
;[25.4, 25.74, 26.0, 26.08, 26.16].forEach((t, i) => popSfx(sfx, t, 0.085, 420 + i * 40, 740 + i * 55, 0.1))

// gift
popSfx(sfx, 28.15, 0.14, 440, 860, 0.14)
popSfx(sfx, 29.86, 0.18, 420, 1100, 0.15)
thump(sfx, 29.92, 0.42)
whoosh(sfx, 29.88, 0.7, 0.15, 0)
sparkleRun(sfx, 29.96, [79, 84, 88, 91, 96, 100, 103], 0.055, 0.09)
sparkleRun(sfx, 31.16, [84, 88, 91, 96], 0.055, 0.06)
popSfx(sfx, 32.02, 0.13, 400, 820, 0.13)
sparkleRun(sfx, 32.08, [88, 91, 96], 0.05, 0.05)

// end
chordHit(sfx, 36.1, [72, 76, 79, 84, 88], 0.9, 0.036)
sparkleRun(sfx, 36.16, [84, 88, 91, 96, 100], 0.05, 0.075)
popSfx(sfx, 37.04, 0.16, 420, 980, 0.16)
;[38.0, 38.14, 38.28, 38.42, 38.7].forEach((t, i) => glock(sfx, t, [84, 88, 91, 96, 100][i], 0.065, i % 2 ? -0.25 : 0.25, 1.0))
popSfx(sfx, 39.0, 0.12, 520, 1040, 0.2)

// ---------- VO schedule + ducking ----------
const voWindows = [
  [0.55, 2.95],
  [4.28, 10.784],
  [12.12, 15.792],
  [16.15, 22.942],
  [24.02, 28.748],
  [28.8, 34.248],
  [36.12, 39.816],
]

const outL = new Float64Array(N)
const outR = new Float64Array(N)
const BASE = 0.74
const DUCK = 0.5
for (let i = 0; i < N; i += 1) {
  const t = i / SR
  let att = 0
  for (const [s, e] of voWindows) {
    if (t < s - 0.16 || t > e + 0.22) continue
    const a = Math.min(1, Math.max(0, (t - (s - 0.16)) / 0.16))
    const b = Math.min(1, Math.max(0, (e + 0.22 - t) / 0.22))
    att = Math.max(att, a * b)
  }
  const g = BASE - (BASE - DUCK) * att
  outL[i] = music.L[i] * g + sfx.L[i] * 0.92
  outR[i] = music.R[i] * g + sfx.R[i] * 0.92
}

// gentle master: DC blocker, soft clip, peak normalize to 0.9, fade tail
let peak = 0
for (let i = 1; i < N; i += 1) {
  outL[i] = outL[i] - 0.9985 * 0 // keep simple
  const vL = Math.tanh(outL[i] * 1.15)
  const vR = Math.tanh(outR[i] * 1.15)
  outL[i] = vL
  outR[i] = vR
  const a = Math.max(Math.abs(vL), Math.abs(vR))
  if (a > peak) peak = a
}
const norm = 0.9 / peak
const fadeStart = Math.floor(39.35 * SR)
const fadeEnd = Math.floor(39.98 * SR)
for (let i = 0; i < N; i += 1) {
  let f = 1
  if (i > fadeStart) f = Math.max(0, 1 - (i - fadeStart) / (fadeEnd - fadeStart))
  outL[i] *= norm * f
  outR[i] *= norm * f
}

// ---------- WAV ----------
const dataBytes = N * 4
const buf = Buffer.alloc(44 + dataBytes)
buf.write('RIFF', 0)
buf.writeUInt32LE(36 + dataBytes, 4)
buf.write('WAVE', 8)
buf.write('fmt ', 12)
buf.writeUInt32LE(16, 16)
buf.writeUInt16LE(1, 20)
buf.writeUInt16LE(2, 22)
buf.writeUInt32LE(SR, 24)
buf.writeUInt32LE(SR * 4, 28)
buf.writeUInt16LE(4, 32)
buf.writeUInt16LE(16, 34)
buf.write('data', 36)
buf.writeUInt32LE(dataBytes, 40)
for (let i = 0; i < N; i += 1) {
  const l = Math.max(-1, Math.min(1, outL[i]))
  const r = Math.max(-1, Math.min(1, outR[i]))
  buf.writeInt16LE(Math.round(l * 32767), 44 + i * 4)
  buf.writeInt16LE(Math.round(r * 32767), 46 + i * 4)
}
const out = join(process.cwd(), 'launch-video', 'audio', 'music-bed.wav')
writeFileSync(out, buf)
console.log('wrote', out, 'peak before norm', peak.toFixed(3), 'bytes', buf.length)
