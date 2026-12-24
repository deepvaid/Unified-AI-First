// A picture for each thing the five stores sell at their registers, drawn as what it is and in the
// colour its name gives. The clothing range has no photographs; same idea as the scooter shop's
// pictures (productArt.ts).
//
// Pure, with no imports, so node:test can load it (tests/business/productArt.test.ts).

type Garment = 'tee' | 'cap' | 'hoodie' | 'jeans' | 'sneaker' | 'jacket' | 'tote'

/** The start of a SKU says what the piece is: TEE-001-BLK-M. */
const BY_SKU: Record<string, Garment> = { TEE: 'tee', CAP: 'cap', HOOD: 'hoodie', JEAN: 'jeans', SNEAK: 'sneaker', JACK: 'jacket', BAG: 'tote' }

const COLOURS: readonly [RegExp, string][] = [
  [/black/i, '#2b2e33'], [/white/i, '#ffffff'], [/navy/i, '#27406b'], [/grey/i, '#8b929b'], [/dark/i, '#33496b'], [/olive/i, '#6b7146'],
]

const SHADE = '#262a31'
const line = (d: string, width: number, colour = SHADE, opacity = 0.28) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round"/>`
/** The piece itself, with an edge so a white one shows on its wall. */
const shape = (d: string, ink: string) => `<path d="${d}" fill="${ink}" stroke="${SHADE}" stroke-opacity="0.35" stroke-width="5" stroke-linejoin="round"/>`

/** Each drawn in a 400 by 400 box. */
const DRAWINGS: Record<Garment, (ink: string) => string> = {
  tee: (ink) => shape('M150 88 Q200 124 250 88 L318 124 L292 186 L264 174 V312 H136 V174 L108 186 L82 124Z', ink) + line('M150 88 Q200 136 250 88', 7),
  cap: (ink) => shape('M100 236 C100 148 150 112 206 112 C262 112 296 156 296 226 L296 240 Q196 214 100 236Z', ink) + shape('M286 222 Q352 228 366 262 Q300 252 220 240 Q256 224 286 222Z', ink) + line('M206 112 Q176 160 178 220 M206 112 Q244 158 246 218', 5) + `<circle cx="206" cy="110" r="8" fill="${SHADE}"/>`,
  hoodie: (ink) => shape('M146 108 L92 146 L78 284 L118 290 L132 206 V316 H268 V206 L282 290 L322 284 L308 146 L254 108Z', ink) + shape('M146 112 Q152 72 200 72 Q248 72 254 112 Q200 152 146 112Z', ink) + line('M182 138 V184 M218 138 V184', 5) + line('M156 288 L170 242 H230 L244 288Z', 6),
  jeans: (ink) => shape('M136 80 H264 L282 320 H218 L200 164 L182 320 H118Z', ink) + line('M134 104 H266 M200 104 V160', 6) + line('M148 106 Q150 138 134 144 M252 106 Q250 138 266 144', 5),
  sneaker: (ink) => shape('M84 176 Q124 196 160 162 L252 226 Q306 234 322 262 V276 H84Z', ink) + `<rect x="78" y="270" width="250" height="26" rx="13" fill="#d9dce0"/>` + line('M174 176 L156 198 M194 190 L176 212 M214 204 L196 226', 7, SHADE, 0.45),
  jacket: (ink) => shape('M150 86 L92 122 L76 286 L116 292 L130 204 V316 H270 V204 L284 292 L324 286 L308 122 L250 86 L200 118Z', ink) + line('M200 118 V316', 6) + line('M150 86 L176 146 L200 118 L224 146 L250 86', 6) + line('M146 216 H180 V250 H146Z M220 216 H254 V250 H220Z', 5),
  tote: (ink) => line('M152 172 Q152 84 200 84 Q248 84 248 172', 13, ink, 1) + shape('M108 156 H292 L308 314 H92Z', ink) + line('M116 182 H284', 5, '#ffffff', 0.4),
}

/** The product's picture, or none for a SKU the registers don't sell. */
export function storeArt(product: { sku: string; name: string }): string | undefined {
  const drawing = BY_SKU[product.sku.split('-')[0]!]
  if (!drawing) return undefined
  const ink = COLOURS.find(([word]) => word.test(product.name))?.[1] ?? '#5b6470'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#dfe4e9"/>${DRAWINGS[drawing](ink)}</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
