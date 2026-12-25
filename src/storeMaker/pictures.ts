// What a product is shown by, in the conversation and in the store: its photo; for a set, its
// parts' photos side by side; else a drawing in the brand's colours. Pure.

import type { BriefPhoto } from './brief.ts'
import type { CatalogItem } from './catalog.ts'
import type { Palette } from './looks.ts'
import { productArt } from './productArt.ts'
import { samplePair } from './sample.ts'

/** Two photos as one square picture. Only photos carried in the page itself can be put inside another picture; null for any other. */
function sideBySide(urls: readonly string[], palette: Palette): string | null {
  if (urls.length !== 2) return null
  const written = samplePair(urls)
  if (written) return written
  if (!urls.every((url) => /^data:image\/[a-z]+;base64,[a-z0-9+/=]+$/i.test(url))) return null
  const halves = urls.map((url, index) => `<image href="${url}" x="${index * 404}" width="396" height="800" preserveAspectRatio="xMidYMid slice"/>`).join('')
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800"><rect width="800" height="800" fill="${palette.paper}"/>${halves}</svg>`)}`
}

/** A product's picture: its first photo, its parts' photos, or a drawing of it in the brand's colours. */
export function pictureOf(item: CatalogItem, items: readonly CatalogItem[], photos: readonly BriefPhoto[], palette: Palette): { url: string; drawn: boolean } {
  const photoOf = (one?: CatalogItem) => photos.find((each) => each.id === one?.photoIds[0])?.url
  const own = photoOf(item)
  if (own) return { url: own, drawn: false }
  const parts = (item.parts ?? []).map((id) => items.find((each) => each.id === id)).filter((part): part is CatalogItem => !!part)
  const pair = sideBySide(parts.map(photoOf).filter((url): url is string => !!url), palette)
  if (pair) return { url: pair, drawn: false }
  const index = Math.max(0, items.findIndex((each) => each.id === item.id))
  return { url: productArt({ shape: item.art, palette, index, parts: parts.map((part) => part.art) }), drawn: true }
}
