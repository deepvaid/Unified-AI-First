// Pictures for the sample apps and themes, drawn from what each does: a small window in its own colour,
// as an SVG data URI for an <img>. No words in them, so nothing to misread or translate. Same idea as
// the shop's product pictures (src/business/productArt.ts). Pure, see model.ts.

import type { TagColor } from '../service/model.ts'

export const APP_DRAWINGS = ['calendar', 'note', 'sizes', 'list', 'label', 'chart', 'settings', 'chat', 'mail', 'stars', 'card', 'route', 'bundle', 'storefront', 'lookbook', 'rooms'] as const
export type AppDrawing = (typeof APP_DRAWINGS)[number]

const HUES: Record<TagColor, { ink: string; soft: string; wash: string }> = {
  sky: { ink: '#0b6f9f', soft: '#bfe0f0', wash: '#e6f3f9' },
  green: { ink: '#1f7a4d', soft: '#c2e4d1', wash: '#e8f5ee' },
  slate: { ink: '#4a5568', soft: '#d0d6df', wash: '#eef1f5' },
  amber: { ink: '#9a6200', soft: '#f3dcae', wash: '#fbf3e1' },
  violet: { ink: '#6741c4', soft: '#d8ccf5', wash: '#f1ecfc' },
  blue: { ink: '#2557b8', soft: '#c6d6f7', wash: '#e9effc' },
  orange: { ink: '#b4500f', soft: '#f6cfb5', wash: '#fcefe6' },
  red: { ink: '#b3302b', soft: '#f3c6c4', wash: '#fbebea' },
}

const LINE = '#dfe3e9'
const TEXT = '#8b94a3'

const bar = (x: number, y: number, width: number, height: number, fill: string, radius = 4) =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${fill}"/>`

const heading = bar(28, 28, 150, 14, '#2b3240', 7) + bar(28, 52, 230, 8, LINE)

/** A five-pointed star around a point. */
const star = (x: number, y: number, size: number, fill: string) => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = (Math.PI / 5) * i - Math.PI / 2
    const reach = i % 2 ? size * 0.45 : size
    return `${(x + Math.cos(angle) * reach).toFixed(1)},${(y + Math.sin(angle) * reach).toFixed(1)}`
  })
  return `<polygon points="${points.join(' ')}" fill="${fill}"/>`
}

const DRAWINGS: Record<AppDrawing, (ink: string, soft: string) => string> = {
  calendar: (ink, soft) => {
    const days = Array.from({ length: 21 }, (_, i) => {
      const chosen = i === 10
      const free = i % 7 < 5
      return bar(28 + (i % 7) * 40, 92 + Math.floor(i / 7) * 56, 32, 44, chosen ? ink : free ? soft : '#f1f3f6', 8)
    }).join('')
    const times = [0, 1, 2, 3].map((i) => bar(330, 92 + i * 40, 102, 28, i === 1 ? ink : '#f1f3f6', 14)).join('')
    return heading + days + times
  },
  note: (ink, soft) =>
    heading
    + bar(28, 88, 250, 184, soft, 14)
    + bar(52, 116, 150, 8, ink) + bar(52, 138, 200, 8, ink) + bar(52, 160, 176, 8, ink) + bar(52, 182, 96, 8, ink)
    + bar(144, 88, 14, 184, ink, 0) + bar(28, 226, 250, 14, ink, 0)
    + bar(306, 92, 126, 10, TEXT) + bar(306, 114, 126, 34, '#f1f3f6', 8) + bar(306, 164, 126, 10, TEXT) + bar(306, 186, 126, 34, '#f1f3f6', 8)
    + bar(306, 238, 126, 34, ink, 17),
  sizes: (ink, soft) =>
    heading
    + bar(28, 88, 150, 184, soft, 14)
    + `<path d="M78 112h50l26 22-14 22-14-8v96H80v-96l-14 8-14-22z" fill="${ink}"/>`
    + [0, 1, 2, 3].map((i) => bar(204 + i * 60, 92, 48, 34, i === 1 ? ink : '#f1f3f6', 17)).join('')
    + [0, 1, 2, 3].map((i) => bar(204, 150 + i * 30, 90, 8, TEXT) + bar(312, 150 + i * 30, 120, 8, i === 1 ? ink : LINE)).join(''),
  list: (ink, soft) =>
    heading
    + [0, 1, 2, 3].map((i) =>
      bar(28, 90 + i * 48, 34, 34, soft, 8) + bar(76, 96 + i * 48, 130, 8, '#2b3240') + bar(76, 112 + i * 48, 90, 7, LINE)
      + bar(330, 96 + i * 48, 102, 22, i % 2 ? soft : ink, 11)).join(''),
  label: (ink, soft) =>
    heading
    + bar(28, 88, 236, 184, '#ffffff', 12) + `<rect x="28.5" y="88.5" width="235" height="183" rx="12" fill="none" stroke="${LINE}"/>`
    + bar(48, 108, 96, 10, '#2b3240') + bar(48, 128, 140, 8, TEXT) + bar(48, 144, 116, 8, TEXT)
    + Array.from({ length: 26 }, (_, i) => bar(48 + i * 7.5, 176, i % 3 ? 3 : 5, 72, '#2b3240', 0)).join('')
    + [0, 1, 2].map((i) => bar(292, 92 + i * 46, 140, 34, i ? '#f1f3f6' : soft, 8)).join('') + bar(292, 238, 140, 34, ink, 17),
  chart: (ink, soft) =>
    heading
    + [84, 60, 108, 92, 128, 116, 150].map((height, i) => bar(36 + i * 58, 256 - height, 34, height, i === 6 ? ink : soft, 6)).join('')
    + bar(28, 264, 404, 2, LINE, 1),
  settings: (ink, soft) =>
    heading
    + [0, 1, 2, 3].map((i) =>
      bar(28, 96 + i * 46, 160, 9, '#2b3240') + bar(28, 113 + i * 46, 240, 7, LINE)
      + bar(384, 96 + i * 46, 48, 26, i === 2 ? '#d5dae1' : ink, 13)
      + `<circle cx="${i === 2 ? 397 : 419}" cy="${109 + i * 46}" r="9" fill="#ffffff"/>`).join('')
    + bar(28, 276, 72, 4, soft, 2),
  chat: (ink, soft) =>
    heading
    + bar(28, 88, 236, 42, '#f1f3f6', 16) + bar(48, 106, 150, 7, TEXT)
    + bar(196, 142, 236, 42, ink, 16) + bar(216, 160, 170, 7, '#ffffff')
    + bar(28, 196, 176, 42, '#f1f3f6', 16) + bar(48, 214, 110, 7, TEXT)
    + bar(28, 252, 352, 28, soft, 14) + `<circle cx="414" cy="266" r="16" fill="${ink}"/>`,
  mail: (ink, soft) =>
    heading
    + bar(110, 92, 240, 158, soft, 16) + `<path d="M122 106l108 78 108-78" fill="none" stroke="${ink}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<circle cx="346" cy="96" r="20" fill="${ink}"/>` + bar(341, 86, 10, 14, '#ffffff', 3) + bar(341, 103, 10, 4, '#ffffff', 2)
    + bar(160, 266, 140, 9, LINE),
  stars: (ink, soft) =>
    heading
    + [0, 1, 2].map((row) =>
      `<circle cx="48" cy="${112 + row * 64}" r="18" fill="${soft}"/>` + [0, 1, 2, 3, 4].map((i) => star(92 + i * 26, 106 + row * 64, 11, row === 1 && i === 4 ? '#d5dae1' : ink)).join('')
      + bar(80, 124 + row * 64, 230, 7, LINE) + bar(80, 137 + row * 64, 160, 7, LINE)).join('')
    + bar(340, 92, 92, 74, soft, 12) + bar(340, 178, 92, 74, '#f1f3f6', 12),
  card: (ink, soft) =>
    heading
    + bar(60, 88, 340, 184, soft, 20)
    + Array.from({ length: 10 }, (_, i) => `<circle cx="${100 + (i % 5) * 65}" cy="${146 + Math.floor(i / 5) * 68}" r="23" fill="${i < 7 ? ink : '#ffffff'}"/>`).join('')
    + [0, 1, 2, 3, 4, 5, 6].map((i) => star(100 + (i % 5) * 65, 146 + Math.floor(i / 5) * 68, 11, '#ffffff')).join(''),
  route: (ink, soft) =>
    heading
    + bar(28, 88, 404, 184, soft, 14)
    + `<path d="M64 232C120 232 112 150 176 150S232 214 292 206 340 122 396 122" fill="none" stroke="#ffffff" stroke-width="16" stroke-linecap="round"/><path d="M64 232C120 232 112 150 176 150S232 214 292 206" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>`
    + `<circle cx="64" cy="232" r="13" fill="${ink}"/><circle cx="292" cy="206" r="22" fill="${ink}"/>` + bar(282, 198, 20, 16, '#ffffff', 3) + `<circle cx="396" cy="122" r="13" fill="#ffffff" stroke="${ink}" stroke-width="6"/>`,
  bundle: (ink, soft) =>
    heading
    + [0, 1, 2].map((i) => bar(28 + i * 148, 92, 108, 108, i === 1 ? soft : '#f1f3f6', 14) + `<circle cx="${82 + i * 148}" cy="146" r="${28 - i * 4}" fill="${i === 1 ? ink : soft}"/>`).join('')
    + [0, 1].map((i) => bar(150 + i * 148, 143, 12, 5, TEXT, 2) + bar(153.5 + i * 148, 139.5, 5, 12, TEXT, 2)).join('')
    + bar(28, 222, 150, 9, '#2b3240') + bar(28, 240, 96, 9, TEXT) + bar(316, 218, 116, 36, ink, 18),
  storefront: (ink, soft) =>
    bar(28, 24, 64, 12, ink, 6) + [0, 1, 2].map((i) => bar(250 + i * 48, 26, 34, 8, TEXT)).join('') + bar(408, 22, 24, 16, '#2b3240', 8)
    + bar(28, 56, 404, 112, soft, 12) + bar(52, 84, 150, 14, '#2b3240', 7) + bar(52, 108, 110, 8, ink) + bar(52, 130, 72, 22, ink, 11)
    + `<circle cx="352" cy="112" r="38" fill="${ink}" opacity="0.35"/><circle cx="386" cy="124" r="24" fill="${ink}"/>`
    + [0, 1, 2, 3].map((i) => bar(28 + i * 103, 186, 95, 62, i % 2 ? soft : '#f1f3f6', 10) + bar(28 + i * 103, 256, 62, 7, '#2b3240') + bar(28 + i * 103, 270, 34, 7, ink)).join(''),
  lookbook: (ink, soft) =>
    bar(28, 24, 64, 12, ink, 6) + [0, 1, 2].map((i) => bar(302 + i * 46, 26, 34, 8, TEXT)).join('')
    + bar(28, 56, 196, 216, soft, 12) + `<path d="M98 116h56l30 26-16 26-14-8v88h-56v-88l-14 8-16-26z" fill="${ink}"/>`
    + bar(236, 56, 196, 102, '#f1f3f6', 12) + bar(256, 80, 96, 12, '#2b3240', 6) + bar(256, 102, 130, 8, TEXT) + bar(256, 122, 64, 18, ink, 9)
    + bar(236, 170, 92, 102, soft, 12) + bar(340, 170, 92, 102, ink, 12),
  rooms: (ink, soft) =>
    bar(28, 24, 64, 12, ink, 6) + [0, 1, 2].map((i) => bar(302 + i * 46, 26, 34, 8, TEXT)).join('')
    + bar(28, 56, 404, 140, soft, 12) + bar(52, 84, 104, 12, '#2b3240', 6) + bar(52, 106, 76, 8, ink) + bar(52, 128, 60, 20, ink, 10)
    + bar(212, 118, 150, 34, ink, 12) + bar(200, 134, 174, 34, ink, 12) + bar(216, 166, 10, 14, '#2b3240', 3) + bar(348, 166, 10, 14, '#2b3240', 3)
    + bar(400, 92, 4, 88, '#2b3240', 2) + `<path d="M386 96h32l-7-26h-18z" fill="${ink}"/>`
    + [0, 1, 2].map((i) => bar(28 + i * 138, 210, 128, 48, i === 1 ? soft : '#f1f3f6', 10) + bar(28 + i * 138, 266, 70, 7, '#2b3240')).join(''),
}

/** An `<img>` source for a picture of an app: a drawing named `art:<name>`, or a picture the partner added. */
export function pictureSrc(picture: string, hue: TagColor): string {
  if (!picture.startsWith('art:')) return picture
  const { ink, soft, wash } = HUES[hue]
  const draw = DRAWINGS[picture.slice(4) as AppDrawing] ?? DRAWINGS.settings
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><rect width="640" height="400" fill="${wash}"/>`
    + `<g transform="translate(90 50)"><rect width="460" height="300" rx="16" fill="#ffffff"/>${draw(ink, soft)}</g></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
