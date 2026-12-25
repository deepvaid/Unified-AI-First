// The colours of a brand: a full palette from one or two colours, made readable whatever was
// picked; the colours a merchant names; and the ones in their photos. Pure, on the contrast
// rules every merchant-picked colour in the app goes through (src/utils/brandContrast.ts).

import { INK_LIGHT, MIN_TEXT_CONTRAST, brandInk, contrastRatio, hexToHsl, hslToHex, isValidHex, onBrand } from '../utils/brandContrast.ts'
import type { Palette } from './looks.ts'

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))

/** `#abc` and `#AABBCC` as `#aabbcc`; null for anything else. */
export function cleanHex(value: unknown): string | null {
  if (typeof value !== 'string' || !isValidHex(value)) return null
  const raw = value.trim().slice(1).toLowerCase()
  return `#${raw.length === 3 ? [...raw].map((c) => c + c).join('') : raw}`
}

const hsl = (hex: string): [number, number, number] => hexToHsl(hex) ?? [0, 0, 0]

/** Moves a colour's hue (in degrees), and its saturation and lightness (each -1 to 1). */
export function shift(hex: string, by: { hue?: number; saturation?: number; lightness?: number }): string {
  const [h, s, l] = hsl(hex)
  return hslToHex((((h + (by.hue ?? 0) / 360) % 1) + 1) % 1, clamp(s + (by.saturation ?? 0)), clamp(l + (by.lightness ?? 0)))
}

/** How far apart two hues are, 0 to 180 degrees. */
export function hueGap(a: string, b: string): number {
  const gap = Math.abs(hsl(a)[0] - hsl(b)[0]) * 360
  return Math.min(gap, 360 - gap)
}

/**
 * A fill that words can sit on. A mid-tone reads in neither near-black nor white; it is
 * darkened until white does. A colour that already works is returned as picked.
 */
function solid(hex: string): string {
  return (contrastRatio(hex, onBrand(hex)) ?? 0) >= MIN_TEXT_CONTRAST ? hex : brandInk(hex, INK_LIGHT)
}

/**
 * The palette with every pair readable: words on the page (7:1) and on the quiet band
 * (4.5:1), and a fill's words on both strong colours. The page and the band are kept light,
 * so the drawn page never turns dark by accident. Colours that already work do not change.
 */
export function readable(palette: Palette): Palette {
  const [ph, ps, pl] = hsl(palette.paper)
  const paper = pl >= 0.94 ? palette.paper : hslToHex(ph, Math.min(ps, 0.4), 0.98)
  const [sh, ss, sl] = hsl(palette.soft)
  const soft = sl >= 0.82 && sl <= 0.97 ? palette.soft : hslToHex(sh, Math.min(ss, 0.75), 0.92)
  let ink = brandInk(palette.ink, paper, 7)
  if ((contrastRatio(ink, soft) ?? 0) < MIN_TEXT_CONTRAST) ink = brandInk(ink, soft)
  return { main: solid(palette.main), pop: solid(palette.pop), soft, paper, ink }
}

/** What the words on a colour are written in. */
export const onColor = onBrand

/** Every pair of text and background a brand is drawn in, for the brand book and the tests. */
export function pairs(palette: Palette): { on: string; text: string; ratio: number }[] {
  const list: [string, string][] = [
    [palette.main, onBrand(palette.main)],
    [palette.pop, onBrand(palette.pop)],
    [palette.soft, palette.ink],
    [palette.paper, palette.ink],
    [palette.paper, brandInk(palette.main, palette.paper)],
  ]
  return list.map(([on, text]) => ({ on, text, ratio: contrastRatio(on, text) ?? 0 }))
}

/** A whole palette from the brand's colour, and a second one when there is one. */
export function paletteFrom(main: string, pop?: string | null): Palette {
  const [h, s] = hsl(main)
  const second = pop && hueGap(main, pop) + (Math.abs(hsl(main)[2] - hsl(pop)[2]) + Math.abs(s - hsl(pop)[1])) * 100 > 24
    ? pop
    // The other side of the wheel, a little short of opposite: a true complement buzzes beside its partner.
    : hslToHex((h + 0.44) % 1, clamp(Math.max(s, 0.45), 0, 0.85), 0.62)
  const tint = Math.min(s, 0.8)
  return readable({
    main,
    pop: second,
    soft: hslToHex(h, tint, 0.92),
    paper: hslToHex(h, tint * 0.35, 0.985),
    ink: hslToHex(h, clamp(s * 0.55, 0, 0.5), 0.11),
  })
}

// ── Colours by name ──────────────────────────────────────────────────────────

/** The colours people say, with the shade meant. Longer names first: "navy blue" is navy, not blue. */
const NAMED: readonly [name: string, hex: string][] = [
  ['Terracotta', '#b5472b'], ['Burnt orange', '#c2531b'], ['Forest green', '#1d5a34'], ['Navy', '#172a5a'], ['Midnight', '#172a45'],
  ['Cobalt', '#2438c9'], ['Royal blue', '#2347c5'], ['Sky blue', '#6db7ea'], ['Periwinkle', '#a9b3f0'], ['Powder blue', '#8fb4cc'], ['Light blue', '#9cc9ea'], ['Denim', '#4a6f96'], ['Teal', '#0f766e'], ['Turquoise', '#1aa6a0'],
  ['Emerald', '#12a573'], ['Mint', '#a5e0c5'], ['Sage', '#7d9680'], ['Olive', '#6b6b2a'], ['Lime', '#c6e63a'], ['Mustard', '#e3a21a'], ['Butter', '#f7e08a'], ['Gold', '#c79a3b'],
  ['Apricot', '#f0a56b'], ['Peach', '#f7b999'], ['Coral', '#ff6f59'], ['Hot pink', '#ff2e88'], ['Blush', '#f3c6c4'], ['Magenta', '#c81e78'],
  ['Crimson', '#cc2f45'], ['Burgundy', '#6d1a2f'], ['Claret', '#5e1428'], ['Rust', '#9c4221'], ['Lavender', '#b9a5e6'], ['Lilac', '#c8b1e4'], ['Plum', '#6d28a8'],
  ['Mahogany', '#5a1f10'], ['Taupe', '#958570'], ['Stone', '#b9a98f'], ['Chocolate', '#5b3a29'], ['Charcoal', '#2b2f36'], ['Slate', '#475569'], ['Sand', '#d9c3a0'], ['Beige', '#dccbb0'], ['Cream', '#f7eedb'], ['Ivory', '#f8f3e6'],
  ['Red', '#cf2f1b'], ['Orange', '#ee7a1a'], ['Yellow', '#f7c92e'], ['Green', '#1d7a45'], ['Blue', '#1f55d6'], ['Purple', '#6f3bb8'], ['Pink', '#f06ba8'],
  ['Brown', '#6d4630'], ['Black', '#1c1b1a'], ['White', '#ffffff'], ['Grey', '#6b7280'], ['Gray', '#6b7280'], ['Silver', '#b8bec7'],
]

/** The colours named in a sentence, in the order they are said. */
export function colorsNamedIn(text: string): { name: string; hex: string }[] {
  let left = text.toLowerCase()
  const found: { name: string; hex: string; at: number }[] = []
  for (const [name, hex] of [...NAMED].sort((a, b) => b[0].length - a[0].length)) {
    const word = new RegExp(`\\b${name.toLowerCase()}\\b`)
    const at = left.search(word)
    if (at < 0) continue
    found.push({ name, hex, at })
    left = left.replace(word, (match) => ' '.repeat(match.length))
  }
  return found.sort((a, b) => a.at - b.at).map(({ name, hex }) => ({ name, hex }))
}

/** What to call a colour: the nearest one people have a word for. */
export function colorName(hex: string): string {
  const [h, s, l] = hsl(hex)
  if (l >= 0.975) return s > 0.3 ? 'Warm white' : 'White'
  if (l <= 0.13) return 'Ink'
  let best = 'Gray'
  let nearest = Infinity
  for (const [name, named] of NAMED) {
    const [nh, ns, nl] = hsl(named)
    const turn = Math.min(Math.abs(h - nh), 1 - Math.abs(h - nh))
    // A hue means little in a colour that has hardly any.
    const gap = (turn * 4 * Math.min(1, (s + ns) / 0.6)) ** 2 + ((s - ns) * 0.7) ** 2 + ((l - nl) * 1.5) ** 2
    if (gap < nearest) {
      nearest = gap
      best = name
    }
  }
  return best === 'Grey' ? 'Gray' : best
}

// ── Colours in a photo ───────────────────────────────────────────────────────

/**
 * The colours a photo is remembered by, strongest first: how much of the picture each covers,
 * weighed by how colourful it is, so a white table and a grey wall do not win. `pixels` is a
 * canvas's RGBA data. A photo with no colour to speak of gives an empty list.
 */
export function mainColors(pixels: ArrayLike<number>, count = 4): string[] {
  const bins = new Map<number, { r: number; g: number; b: number; n: number }>()
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3]! < 200) continue
    const [r, g, b] = [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!]
    const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255
    if (chroma < 0.12) continue
    // Colour counts for more than size: a terracotta blanket says more than the taupe wall behind it.
    const weight = chroma ** 1.6
    // Wide bins, so one cloth in light and shade is one colour and not twenty.
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5)
    const bin = bins.get(key) ?? { r: 0, g: 0, b: 0, n: 0 }
    bin.r += r * weight
    bin.g += g * weight
    bin.b += b * weight
    bin.n += weight
    bins.set(key, bin)
  }
  const total = pixels.length / 4
  const picked: { r: number; g: number; b: number }[] = []
  for (const bin of [...bins.values()].sort((a, b) => b.n - a.n)) {
    // A speck is not one of the photo's colours.
    if (picked.length >= count || bin.n < total * 0.0008) break
    const color = { r: bin.r / bin.n, g: bin.g / bin.n, b: bin.b / bin.n }
    if (picked.every((other) => Math.hypot(color.r - other.r, color.g - other.g, color.b - other.b) > 64)) picked.push(color)
  }
  return picked.map(({ r, g, b }) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`)
}

const chromaOf = (hex: string): number => {
  const [, s, l] = hsl(hex)
  return s * (1 - Math.abs(2 * l - 1))
}

/**
 * The colours of several photos as one list, strongest first. A colour unlike the others keeps its
 * place even when it is second or third in its own photo: one blue vase among orange mugs is what
 * makes the shop's colours a pair.
 */
export function colorsTogether(photos: readonly (readonly string[])[], count = 5): string[] {
  const all: string[] = []
  for (let rank = 0; rank < Math.max(0, ...photos.map((colors) => colors.length)); rank++) {
    for (const colors of photos) {
      const hex = colors[rank]
      if (hex && all.every((other) => hueGap(other, hex) >= 14 || Math.abs(hsl(other)[2] - hsl(hex)[2]) >= 0.14 || Math.abs(hsl(other)[1] - hsl(hex)[1]) >= 0.25)) all.push(hex)
    }
  }
  const unlike: string[] = []
  for (const hex of all) if (unlike.length < 3 && chromaOf(hex) >= 0.2 && unlike.every((other) => hueGap(other, hex) >= 60)) unlike.push(hex)
  const kept = new Set([...unlike, ...all.filter((hex) => !unlike.includes(hex)).slice(0, count - unlike.length)])
  return all.filter((hex) => kept.has(hex))
}

/** Two of a photo's colours that can stand beside each other without one passing for the other. */
const apart = (a: string, b: string): boolean => hueGap(a, b) >= 24 || Math.abs(hsl(a)[2] - hsl(b)[2]) >= 0.24 || Math.abs(hsl(a)[1] - hsl(b)[1]) >= 0.3

/**
 * A palette on the colours of the merchant's photos; null when they have none to offer. The most
 * colourful of them is the brand's own, a pale one only when there is nothing stronger, and the
 * second colour is another of theirs. `whole` is false when the photos had only one to give and
 * the second was worked out from it, so nobody is told it came from a photo.
 */
export function paletteFromPhotos(colors: readonly string[]): { palette: Palette; whole: boolean } | null {
  // They come strongest first, so an early one keeps an edge over one that is only brighter.
  const strength = (hex: string) => chromaOf(hex) * (hsl(hex)[2] > 0.68 || hsl(hex)[2] < 0.22 ? 0.5 : 1) * 0.8 ** colors.indexOf(hex)
  const [main, ...rest] = [...colors].sort((a, b) => strength(b) - strength(a))
  if (!main) return null
  const pop = rest.filter((hex) => apart(main, hex)).sort((a, b) => chromaOf(b) + hueGap(main, b) / 180 - chromaOf(a) - hueGap(main, a) / 180)[0]
  const palette = paletteFrom(main, pop)
  // Two shades of one hue are far enough apart by lightness; paletteFrom keeps the one it is given.
  return { palette, whole: !!pop && hueGap(palette.pop, pop) < 12 }
}
