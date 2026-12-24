// The loader's ring: Da Vinci's mark (mark.ts) put to work. The mark's own mist and shimmer, dot for
// dot, with a lit arc travelling round it and a soft glow under the arc's head. The dots gather into
// the ring when it appears, breathe while it waits, and with a value the ring fills with lit dots
// from the top. At `sm` the mist would vanish, so a small ring has fewer, larger dots of its own.
//
// Two inks, both read from CSS: the dust is the text colour around the loader, the arc is the
// canvas's own `color`. All on the mark's one shared ticker.

import { getMist, getShimmer, rng, startTicking, stopTicking, type Ticking } from './mark'

const TAU = Math.PI * 2
const TOP = -Math.PI / 2
const LAP = 1900 // ms for the arc to go round once
const TURN = 26000 // ms for the dust to turn once, the other way (the mark turns that way too)
const BREATH = 3800 // ms
const GATHER = 750 // ms for the dots to come together
const TAIL = 0.62 // share of the ring the arc's tail covers
const FINE_FROM = 56 // px: from here up the ring is the mark's own dots
const REACH = 256 // the mark's half-size, in its own space
const RIM = 0.67 // where the mark's band ends and its dust begins, as a share of the radius

interface Dot {
  /** Angle, and distance from the centre as a share of the radius. */
  a: number
  r: number
  /** Strength at rest. */
  o: number
  /** How far out the dot starts before it gathers. */
  from: number
  /** Dust outside the band: it turns with the ring but the arc does not light it fully. */
  dust: boolean
  /** A shimmer dot: seconds of one twinkle, and where in it the dot starts. */
  twinkle?: { dur: number; phase: number }
}

function markDots(): Dot[] {
  const place = (x: number, y: number, i: number) => {
    const r = Math.hypot(x - REACH, y - REACH) / REACH
    return { a: Math.atan2(y - REACH, x - REACH), r, from: 0.1 + rng(i * 5 + 13) * 0.35, dust: r > RIM }
  }
  return [
    ...getMist().map((d, i) => ({ ...place(d.x, d.y, i), o: d.o })),
    ...getShimmer().map((d, i) => ({ ...place(d.x, d.y, i), o: 0.6 * (0.12 + 0.88 * d.rr), twinkle: d })),
  ]
}

function smallDots(px: number): Dot[] {
  const band = Math.round(14 + px * 1.9)
  return Array.from({ length: band }, (_, i) => {
    const t = rng(i * 5 + 11)
    return {
      a: (i / band) * TAU + (rng(i * 5 + 10) - 0.5) * 0.1,
      r: 0.62 + t * 0.2,
      o: (0.2 + rng(i * 5 + 12) * 0.3) * (0.45 + 0.55 * t),
      from: 0.15 + rng(i * 5 + 13) * 0.35,
      dust: false,
    }
  })
}

export interface LoaderRingOptions {
  /** 0–100 fills the ring from the top; undefined is "working, no telling how long". */
  value?: number
  /** One still picture, redrawn only when the value, size or theme changes. */
  reducedMotion?: boolean
}

export class LoaderRing implements Ticking {
  private ctx: CanvasRenderingContext2D | null
  private canvas: HTMLCanvasElement
  private still: boolean
  private value: number | undefined
  /** The share of the ring shown lit; eases to the value. */
  private shown: number
  private dots: Dot[] = []
  private px = 0
  private dpr = 1
  private elapsed = 0
  private frameNo = 0
  private arcInk = ''
  private dustInk = ''
  private ro: ResizeObserver
  private io: IntersectionObserver | null = null

  constructor(canvas: HTMLCanvasElement, options: LoaderRingOptions = {}) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.still = options.reducedMotion ?? false
    this.value = options.value
    this.shown = this.still ? this.share() : 0
    this.measure()
    this.refresh()
    this.ro = new ResizeObserver(() => {
      this.measure()
      if (this.still) this.draw()
    })
    this.ro.observe(canvas)
    if (this.still) return
    // Drawn only while it can be seen: scrolled away or in a hidden panel, it stops.
    this.io = new IntersectionObserver((entries) => {
      if (entries[entries.length - 1]?.isIntersecting) startTicking(this)
      else stopTicking(this)
    })
    this.io.observe(canvas)
  }

  private share(): number {
    return Math.min(100, Math.max(0, this.value ?? 0)) / 100
  }

  setValue(value: number | undefined): void {
    this.value = value
    if (this.still) {
      this.shown = this.share()
      this.draw()
    }
  }

  /** Read the two inks again, after a theme change. */
  refresh(): void {
    this.arcInk = getComputedStyle(this.canvas).color
    this.dustInk = getComputedStyle(this.canvas.parentElement ?? this.canvas).color
    if (this.still) this.draw()
  }

  private measure(): void {
    const px = this.canvas.clientWidth || 1
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5)
    if (px === this.px && dpr === this.dpr) return
    this.px = px
    this.dpr = dpr
    this.canvas.width = this.canvas.height = Math.round(px * dpr)
    this.dots = px < FINE_FROM ? smallDots(px) : markDots()
  }

  render(dt: number): void {
    if (this.frameNo++ % 12 === 0) this.refresh()
    this.elapsed += dt
    this.shown += (this.share() - this.shown) * (1 - Math.exp(-dt / 160))
    this.draw()
  }

  private draw(): void {
    const { ctx, px, elapsed, still } = this
    if (!ctx) return
    const radius = px / 2
    const gathered = still ? 1 : 1 - Math.pow(1 - Math.min(1, elapsed / GATHER), 3)
    const breath = still ? 1 : 1 + 0.022 * Math.sin((TAU * elapsed) / BREATH)
    const turn = still ? 0 : (-TAU * elapsed) / TURN
    const head = elapsed / LAP
    const fine = px >= FINE_FROM
    const dotR = fine ? 0.42 + px * 0.0014 : 0.74 + px * 0.0022
    const grows = fine ? 0.25 : 0.75

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    ctx.clearRect(0, 0, px, px)
    if (fine && !still) this.glow(ctx, this.value === undefined ? head : this.shown, gathered)

    for (const dot of this.dots) {
      const angle = dot.a + turn
      /** Where the dot stands round the ring, 0–1 clockwise from the top. */
      const at = (((angle - TOP) / TAU) % 1 + 1) % 1
      /** How long ago the arc's head passed it, as a share of a lap. */
      const behind = (((head - at) % 1) + 1) % 1
      const tail = behind < TAIL ? Math.pow(1 - behind / TAIL, 1.7) : 0
      const nose = behind > 0.96 ? (behind - 0.96) / 0.04 : 0
      // Still with no value, the whole ring is evenly half lit: an arc would read as progress.
      let lit = still ? 0.45 : Math.max(tail, nose)

      if (this.value !== undefined) {
        const filled = Math.min(1, Math.max(0, (this.shown - at) * 40 + (this.shown >= 0.995 ? 1 : 0)))
        // The filled part is lit through; the arc still runs over it, so a value that is not
        // moving does not look stuck.
        lit = filled * (0.62 + (still ? 0.2 : 0.38 * lit))
      }
      if (dot.dust) lit *= 0.4

      const wave = still ? 0 : lit * lit * 0.05
      const r = radius * Math.min(0.985, (dot.r * breath + wave) * (1 + (1 - gathered) * dot.from))
      const x = radius + Math.cos(angle) * r
      const y = radius + Math.sin(angle) * r

      const { twinkle } = dot
      const o = twinkle && !still
        ? dot.o * (0.6 + 0.4 * Math.sin(TAU * (elapsed / 1000 / twinkle.dur + twinkle.phase)))
        : dot.o

      ctx.globalAlpha = o * gathered * (1 - lit)
      ctx.fillStyle = this.dustInk
      ctx.beginPath()
      ctx.arc(x, y, dotR, 0, TAU)
      ctx.fill()
      if (lit > 0.02) {
        ctx.globalAlpha = Math.min(1, lit * (0.7 + o)) * gathered
        ctx.fillStyle = this.arcInk
        ctx.beginPath()
        ctx.arc(x, y, dotR * (1 + lit * grows), 0, TAU)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
  }

  /** The accent's soft light under the arc's head, or under the edge of the filled part. */
  private glow(ctx: CanvasRenderingContext2D, at: number, gathered: number): void {
    const radius = this.px / 2
    const strength = this.value === undefined ? 1 : Math.min(1, this.shown * 10, (1 - this.shown) * 10)
    const x = radius + Math.cos(TOP + at * TAU) * radius * 0.6
    const y = radius + Math.sin(TOP + at * TAU) * radius * 0.6
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius * 0.4)
    for (const [stop, share] of [[0, 14], [0.35, 8], [0.7, 2], [1, 0]] as const) {
      light.addColorStop(stop, `color-mix(in srgb, ${this.arcInk} ${share}%, transparent)`)
    }
    ctx.globalAlpha = gathered * Math.max(0, strength)
    ctx.fillStyle = light
    ctx.fillRect(0, 0, this.px, this.px)
  }

  destroy(): void {
    this.ro.disconnect()
    this.io?.disconnect()
    stopTicking(this)
  }
}
