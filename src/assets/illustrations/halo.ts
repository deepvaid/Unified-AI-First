// The ring of dots behind every illustration: Da Vinci's mark (src/lib/davinci-orb/mark.ts), still
// and thinned out for a drawing. A dense band with a soft inner edge, dust fading outward, brighter
// at the top left than at the foot, where the drawing stands on its shadow.
//
// Dots are zero-length strokes, so a few hundred of them are five paths and no ids.

import { rng } from '@/lib/davinci-orb/mark'

const TAU = Math.PI * 2
/** Centre and band, in the drawings' 160 × 120 viewBox. */
const CX = 80
const CY = 59
const INNER = 42
const OUTER = 51
const REACH = 59
/** Where the ground shadow begins: a dot on it reads as dirt. */
const FOOT = 97
/** The strongest point of the ring: up and to the left, where the drawings' light comes from. */
const LIT = -TAU * 0.36
const LEVELS = [0.24, 0.4, 0.56, 0.72, 0.9]

function dot(i: number, count: number, radius: number, strength: number) {
  const a = (i / count) * TAU + (rng(i * 5 + 10) - 0.5) * 0.12
  const lit = 0.5 + 0.5 * Math.cos(a - LIT)
  return { x: CX + Math.cos(a) * radius, y: CY + Math.sin(a) * radius, o: strength * (0.4 + 0.6 * lit) }
}

const dots = [
  ...Array.from({ length: 260 }, (_, i) => {
    const t = rng(i * 5 + 11)
    return dot(i, 260, INNER + t * (OUTER - INNER), (0.35 + rng(i * 5 + 12) * 0.5) * (0.3 + 0.75 * t))
  }),
  ...Array.from({ length: 130 }, (_, i) => {
    const t = rng(i * 7 + 51)
    return dot(i, 130, OUTER + t * (REACH - OUTER), (0.2 + rng(i * 3 + 20) * 0.35) * (1 - t * 0.8))
  }),
].filter((d) => d.y < FOOT)

/** A round patch of the ring a drawing keeps empty, in the same viewBox. */
export interface ClearPatch {
  x: number
  y: number
  r: number
}

/** One path per strength of dot. */
export function haloPaths(clear?: ClearPatch) {
  const kept = clear ? dots.filter((d) => Math.hypot(d.x - clear.x, d.y - clear.y) > clear.r) : dots
  return LEVELS.map((opacity, level) => ({
    opacity,
    d: kept
      .filter((d) => Math.min(LEVELS.length - 1, Math.floor(d.o / 0.14)) === level)
      .map((d) => `M${d.x.toFixed(1)} ${d.y.toFixed(1)}h0`)
      .join(''),
  }))
}
