// A picture for each thing the scooter shop sells, drawn from what the product is: an SVG as a data
// URI, for an <img>. The shop has no photographs, and a random stock photo (a lighthouse on a brake
// pad) says less than none. Same idea as the demo stores' pack shots (src/storefront/packShot.ts).
//
// Pure, with no imports but a type, so node:test can load it (tests/business/productArt.test.ts).

import type { CatalogueProduct } from './catalogue.ts'

type Drawing = 'scooter' | 'bike' | 'helmet' | 'light' | 'vest' | 'pads' | 'tyre' | 'battery' | 'tool' | 'lock' | 'bag' | 'mount' | 'pump' | 'bottle' | 'gloves' | 'bell' | 'card'

/** The first word that fits decides the drawing. The two vehicle categories are drawn by category. */
const BY_NAME: readonly [RegExp, Drawing][] = [
  [/helmet/i, 'helmet'],
  [/vest/i, 'vest'],
  [/pad set|guards/i, 'pads'],
  [/light/i, 'light'],
  [/sealant/i, 'bottle'],
  [/pump/i, 'pump'],
  [/tyre|tube|puncture/i, 'tyre'],
  [/battery|charger/i, 'battery'],
  [/brake|tune-up/i, 'tool'],
  [/lock/i, 'lock'],
  [/phone/i, 'mount'],
  [/bag|pannier|strap|cover/i, 'bag'],
  [/gloves/i, 'gloves'],
  [/bell/i, 'bell'],
  [/gift card/i, 'card'],
]

export function drawingFor({ name, category }: Pick<CatalogueProduct, 'name' | 'category'>): Drawing {
  if (category === 'Electric Scooters') return 'scooter'
  if (category === 'E-Bikes') return 'bike'
  // "Brake pads" are a part, not body armour.
  if (/brake pad/i.test(name)) return 'tool'
  return BY_NAME.find(([word]) => word.test(name))?.[1] ?? 'tool'
}

/** Each brand keeps one colour across its range, as a brand does: `ink` is the product, `wash` the wall behind it. */
const BRAND: Record<string, { ink: string; wash: string }> = {
  Boltline: { ink: '#1f5f8b', wash: '#e3eff6' },
  Northlane: { ink: '#2f6b57', wash: '#e3f0ea' },
  Halocap: { ink: '#3b414b', wash: '#eceef1' },
  Brightbeam: { ink: '#c07a16', wash: '#fbf0dc' },
  Gripwell: { ink: '#b0452f', wash: '#f9e8e3' },
  'Scooter Village': { ink: '#5a4fa3', wash: '#eceaf7' },
}
const PLAIN = { ink: '#4b5563', wash: '#eef0f3' }

/** A product named by its colour is that colour. */
const NAMED: readonly [RegExp, string][] = [
  [/matte black/i, '#2b2e33'],
  [/sand/i, '#c2a578'],
  [/sky blue/i, '#5aa9d6'],
  [/brass/i, '#b98a2f'],
]

const DARK = '#262a31'
const PALE = '#ffffff'

const wheel = (x: number, y: number, r: number) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${DARK}"/><circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="#cfd5dc"/><circle cx="${x}" cy="${y}" r="${r * 0.2}" fill="${DARK}"/>`
const line = (d: string, colour: string, width: number) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`

/** Each drawn in a 400 by 400 box, standing on y = 312. */
const DRAWINGS: Record<Drawing, (ink: string) => string> = {
  scooter: (ink) =>
    line('M262 270 L230 104', ink, 14) + line('M200 108 L262 92', DARK, 12) + `<rect x="222" y="88" width="26" height="18" rx="5" fill="${DARK}"/>`
    + `<path d="M104 262 h132 l22 -26 h14 l10 34 h-28 l-14 14 H104 a11 11 0 0 1 0 -22Z" fill="${ink}"/>`
    + `<rect x="112" y="254" width="112" height="9" rx="4" fill="${DARK}"/>`
    + wheel(112, 286, 26) + wheel(276, 286, 26) + line('M252 258 Q276 244 300 262', ink, 9) + line('M88 262 Q100 250 124 254', ink, 8),
  bike: (ink) =>
    wheel(108, 254, 58) + wheel(292, 254, 58)
    + line('M108 254 L160 166 L252 160 L190 254 Z', ink, 12) + line('M190 254 L150 146', ink, 12) + line('M292 254 L246 136', ink, 12)
    + `<rect x="170" y="172" width="70" height="24" rx="10" transform="rotate(-56 205 184)" fill="${DARK}"/>`
    + line('M128 142 H172', DARK, 14) + line('M246 136 L240 118 H274', DARK, 10) + `<circle cx="190" cy="254" r="17" fill="${DARK}"/>`,
  helmet: (ink) =>
    `<path d="M84 238 C84 146 138 98 206 98 C280 98 322 156 322 226 C322 240 314 246 302 246 L108 252 C92 252 84 248 84 238Z" fill="${ink}"/>`
    + `<path d="M84 238 C84 146 138 98 206 98 C160 112 128 164 126 251 L108 252 C92 252 84 248 84 238Z" fill="${PALE}" opacity="0.16"/>`
    + line('M170 128 C152 152 146 176 146 206', PALE, 10).replace('/>', ' opacity="0.55"/>') + line('M214 122 C200 150 196 176 196 204', PALE, 10).replace('/>', ' opacity="0.55"/>') + line('M258 136 C250 158 246 180 246 202', PALE, 10).replace('/>', ' opacity="0.55"/>')
    + line('M130 252 Q152 306 206 308 Q250 300 268 248', DARK, 8) + `<rect x="190" y="298" width="30" height="16" rx="5" fill="${DARK}"/>`,
  light: (ink) =>
    `<path d="M240 178 L356 116 V286 L240 224Z" fill="#ffd76a" opacity="0.5"/>`
    + `<rect x="92" y="156" width="118" height="90" rx="22" fill="${DARK}"/><rect x="196" y="146" width="48" height="110" rx="16" fill="${ink}"/><rect x="230" y="160" width="16" height="82" rx="8" fill="#fff3cf"/>`
    + `<circle cx="136" cy="201" r="11" fill="${ink}"/><path d="M128 246 h46 v34 a14 14 0 0 1 -14 14 h-18 a14 14 0 0 1 -14 -14Z" fill="${ink}"/>`,
  vest: (ink) =>
    `<path d="M144 92 L176 92 Q200 130 224 92 L256 92 L286 150 L270 166 V300 a12 12 0 0 1 -12 12 H142 a12 12 0 0 1 -12 -12 V166 L114 150Z" fill="${ink}"/>`
    + `<path d="M130 222 H270 V248 H130Z" fill="#fff3cf"/><path d="M156 92 H174 V222 H156Z M226 92 H244 V222 H226Z" fill="#fff3cf"/>` + line('M200 126 V312', DARK, 5),
  pads: (ink) =>
    [['122', ink], ['208', ink]].map(([x, c]) => `<g transform="translate(${x} 0)"><rect x="0" y="104" width="70" height="204" rx="30" fill="${DARK}"/><ellipse cx="35" cy="168" rx="30" ry="46" fill="${c}"/><ellipse cx="35" cy="262" rx="24" ry="28" fill="${c}" opacity="0.85"/><ellipse cx="28" cy="152" rx="10" ry="18" fill="${PALE}" opacity="0.25"/></g>`).join(''),
  tyre: (ink) =>
    `<circle cx="200" cy="204" r="108" fill="${DARK}"/><circle cx="200" cy="204" r="70" fill="${ink}"/><circle cx="200" cy="204" r="52" fill="#dfe4e9"/>`
    + `<circle cx="200" cy="204" r="92" fill="none" stroke="${PALE}" stroke-opacity="0.3" stroke-width="9" stroke-dasharray="15 14"/><circle cx="200" cy="204" r="14" fill="${DARK}"/>`,
  battery: (ink) =>
    `<rect x="160" y="84" width="80" height="26" rx="8" fill="${DARK}"/><rect x="126" y="102" width="148" height="210" rx="22" fill="${ink}"/><rect x="126" y="102" width="40" height="210" rx="20" fill="${PALE}" opacity="0.14"/><path d="M212 146 L168 216 H198 L188 268 L234 196 H204Z" fill="#ffd76a"/>`,
  tool: (ink) =>
    `<path d="M262 92 a56 56 0 0 0 -66 74 L104 258 a26 26 0 0 0 37 37 L234 204 a56 56 0 0 0 74 -66 L272 172 L236 164 L228 128Z" fill="${ink}"/><circle cx="123" cy="276" r="10" fill="${PALE}" opacity="0.7"/>`,
  lock: (ink) =>
    line('M146 190 V148 a54 54 0 0 1 108 0 V190', DARK, 24) + `<rect x="110" y="184" width="180" height="128" rx="24" fill="${ink}"/><rect x="110" y="184" width="46" height="128" rx="22" fill="${PALE}" opacity="0.14"/><circle cx="200" cy="238" r="15" fill="${PALE}"/><rect x="194" y="244" width="12" height="32" rx="6" fill="${PALE}"/>`,
  bag: (ink) =>
    line('M156 140 Q156 92 200 92 Q244 92 244 140', DARK, 13) + `<path d="M118 138 H282 L298 288 a22 22 0 0 1 -22 24 H124 a22 22 0 0 1 -22 -24Z" fill="${ink}"/><path d="M114 176 H286 L290 214 Q200 246 110 214Z" fill="${DARK}" opacity="0.28"/><rect x="180" y="204" width="40" height="34" rx="8" fill="#fff3cf"/>`,
  mount: (ink) =>
    line('M88 288 H312', DARK, 18) + `<rect x="182" y="244" width="36" height="52" rx="8" fill="${ink}"/><rect x="138" y="80" width="124" height="176" rx="20" fill="${DARK}"/><rect x="149" y="94" width="102" height="148" rx="10" fill="#d9ebf5"/>`
    + line('M172 212 L196 172 L214 188 L232 140', ink, 8) + `<circle cx="232" cy="136" r="10" fill="${ink}"/><rect x="126" y="142" width="22" height="44" rx="8" fill="${ink}"/><rect x="252" y="142" width="22" height="44" rx="8" fill="${ink}"/>`,
  pump: (ink) =>
    `<rect x="136" y="84" width="128" height="22" rx="11" fill="${DARK}"/><rect x="193" y="102" width="14" height="66" fill="#aeb6bf"/><rect x="176" y="156" width="48" height="140" rx="10" fill="${ink}"/><rect x="148" y="292" width="104" height="20" rx="8" fill="${DARK}"/>` + line('M224 268 Q300 260 284 190', DARK, 9) + `<circle cx="284" cy="182" r="12" fill="${ink}"/>`,
  bottle: (ink) =>
    `<rect x="184" y="80" width="32" height="40" rx="6" fill="${DARK}"/><path d="M166 122 H234 Q258 136 258 170 V290 a22 22 0 0 1 -22 22 H164 a22 22 0 0 1 -22 -22 V170 Q142 136 166 122Z" fill="${ink}"/><rect x="142" y="190" width="116" height="74" fill="${PALE}" opacity="0.88"/><path d="M200 200 q20 26 20 38 a20 20 0 0 1 -40 0 q0 -12 20 -38Z" fill="${ink}"/>`,
  gloves: (ink) =>
    `<path d="M132 312 V204 L112 172 a13 13 0 0 1 22 -14 L148 180 V112 a14 14 0 0 1 28 0 V98 a14 14 0 0 1 28 0 v14 a14 14 0 0 1 28 0 v18 a13 13 0 0 1 26 0 V230 Q258 262 244 278 V312Z" fill="${ink}"/><rect x="126" y="276" width="124" height="36" rx="8" fill="${DARK}"/>` + line('M176 122 V172 M204 118 V172 M232 126 V172', PALE, 4).replace('/>', ' opacity="0.45"/>'),
  bell: (ink) =>
    `<path d="M92 244 a108 108 0 0 1 216 0Z" fill="${ink}"/><path d="M116 244 a84 84 0 0 1 70 -82 a108 108 0 0 0 -46 82Z" fill="${PALE}" opacity="0.35"/><rect x="82" y="240" width="236" height="22" rx="11" fill="${DARK}"/><circle cx="200" cy="130" r="13" fill="${DARK}"/><rect x="178" y="262" width="44" height="50" rx="10" fill="${DARK}"/>`,
  card: (ink) =>
    `<g transform="rotate(-7 200 200)"><rect x="78" y="126" width="244" height="152" rx="18" fill="${ink}"/><path d="M78 184 H322 V210 H78Z" fill="${PALE}" opacity="0.18"/><path d="M200 196 q-38 -44 -44 -14 q-2 16 44 14 q46 2 44 -14 q-6 -30 -44 14Z" fill="none" stroke="#fff3cf" stroke-width="8"/><rect x="196" y="126" width="9" height="152" fill="#fff3cf"/></g>`,
}

/** The product's picture, the same one every time. */
export function productArt(product: Pick<CatalogueProduct, 'name' | 'category' | 'vendor'>): string {
  const brand = BRAND[product.vendor] ?? PLAIN
  const ink = NAMED.find(([word]) => word.test(product.name))?.[1] ?? brand.ink
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="${brand.wash}"/><ellipse cx="200" cy="316" rx="122" ry="8" fill="${DARK}" opacity="0.1"/>${DRAWINGS[drawingFor(product)](ink)}</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
