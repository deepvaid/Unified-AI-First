// The loader's ring: Da Vinci's mark (mark.ts) put to work. The same uneven band of fine dots and the
// same slow turn, with a lit arc travelling round it. The dots gather into the ring when it appears,
// breathe while it waits, and with a value the ring fills with lit dots from the top.
//
// Two inks, both read from CSS: the dust is the text colour around the loader, the arc is the
// canvas's own `color`. A few hundred small arcs a frame, on the mark's one shared ticker.

import { rng, startTicking, stopTicking, type Ticking } from './mark'

const TAU = Math.PI * 2
const TOP = -Math.PI / 2
const LAP = 1900 // ms for the arc to go round once
const TURN = 26000 // ms for the dust to turn once, the other way (the mark turns that way too)
const BREATH = 3800 // ms
const GATHER = 750 // ms for the dots to come together
const TAIL = 0.62 // share of the ring the arc's tail covers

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
}

/** More dots for a larger ring, so 32px reads as a ring and 160px stays fine. */
function buildDots(px: number): Dot[] {
  const band = Math.round(14 + px * 1.9)
  const dust = px < 56 ? 0 : Math.round(px * 0.9)
  const dots: Dot[] = []
  for (let i = 0; i < band; i++) {
    const t = rng(i * 5 + 11)
    dots.push({
      a: (i / band) * TAU + (rng(i * 5 + 10) - 0.5) * 0.1,
      r: 0.62 + t * 0.2,
      o: (0.2 + rng(i * 5 + 12) * 0.3) * (0.45 + 0.55 * t),
      from: 0.15 + rng(i * 5 + 13) * 0.35,
      dust: false,
    })
  }
  for (let i = 0; i < dust; i++) {
    const t = rng(i * 7 + 51)
    dots.push({
      a: (i / dust) * TAU + (rng(i * 5 + 100) - 0.5) * 0.5,
      r: 0.83 + t * 0.14,
      o: (0.1 + rng(i * 3 + 20) * 0.16) * (1 - t * 0.6),
      from: 0.1 + rng(i * 5 + 14) * 0.2,
      dust: true,
    })
  }
  return dots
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
    this.dots = buildDots(px)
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
    const head = still ? 0.12 : elapsed / LAP
    const dotR = 0.74 + px * 0.0022

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    ctx.clearRect(0, 0, px, px)

    for (const dot of this.dots) {
      const angle = dot.a + turn
      /** Where the dot stands round the ring, 0–1 clockwise from the top. */
      const at = (((angle - TOP) / TAU) % 1 + 1) % 1
      /** How long ago the arc's head passed it, as a share of a lap. */
      const behind = (((head - at) % 1) + 1) % 1
      const tail = behind < TAIL ? Math.pow(1 - behind / TAIL, 1.7) : 0
      const nose = behind > 0.96 ? (behind - 0.96) / 0.04 : 0
      let lit = Math.max(tail, nose)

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

      ctx.globalAlpha = dot.o * gathered * (1 - lit)
      ctx.fillStyle = this.dustInk
      ctx.beginPath()
      ctx.arc(x, y, dotR, 0, TAU)
      ctx.fill()
      if (lit > 0.02) {
        ctx.globalAlpha = Math.min(1, lit * (0.7 + dot.o)) * gathered
        ctx.fillStyle = this.arcInk
        ctx.beginPath()
        ctx.arc(x, y, dotR * (1 + lit * 0.75), 0, TAU)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
  }

  destroy(): void {
    this.ro.disconnect()
    this.io?.disconnect()
    stopTicking(this)
  }
}
