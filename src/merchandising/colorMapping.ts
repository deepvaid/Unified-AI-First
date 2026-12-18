// Colour mapping: the colour names a store's products use, gathered into groups that the colour
// filter shows as one swatch ("Heather Grey" and "Charcoal Grey" under Grey). Pure —
// tests/merchandising/colorMapping.test.ts. As Findify's Settings › Primary setup › Color mapping.

import { NEUTRAL_SWATCH, guessSwatch } from '../components/products/swatchGuess.ts'

export interface ColorGroup {
  id: string
  channelId: string
  name: string
  /** The swatch, #rrggbb. A pattern image replaces it when set. */
  hex: string
  patternUrl?: string
  /** The product colour names in the group. A name is in one group at most. */
  colors: string[]
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** Every colour name the products use, once each, A–Z. */
export function productColors(products: { color: string; colors?: string[] }[]): string[] {
  const seen = new Map<string, string>()
  for (const p of products) {
    for (const raw of p.colors?.length ? p.colors : [p.color]) {
      const color = raw.trim()
      if (color && !seen.has(color.toLowerCase())) seen.set(color.toLowerCase(), color)
    }
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b))
}

const title = (word: string) => word[0]!.toUpperCase() + word.slice(1).toLowerCase()

/** The colour family a name belongs to ("Heather Grey" → Grey), or null when its name says no colour. */
function familyOf(color: string): string | null {
  const words = color.trim().split(/[\s-]+/).filter(Boolean)
  const last = words[words.length - 1] ?? ''
  if (last && guessSwatch(last) !== NEUTRAL_SWATCH) return title(last)
  return guessSwatch(color) !== NEUTRAL_SWATCH ? words.map(title).join(' ') : null
}

/** Groups to start from: one per colour family the names belong to. A name with no family stays unmapped. */
export function defaultColorGroups(colors: string[], channelId: string): ColorGroup[] {
  const groups = new Map<string, ColorGroup>()
  for (const color of colors) {
    const family = familyOf(color)
    if (!family) continue
    const key = family.toLowerCase()
    const group = groups.get(key) ?? { id: `cg-${key.replace(/[^a-z0-9]+/g, '-')}`, channelId, name: family, hex: guessSwatch(family), colors: [] }
    group.colors.push(color)
    groups.set(key, group)
  }
  return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name))
}

/** The names no group holds yet. */
export function unmappedColors(colors: string[], groups: ColorGroup[]): string[] {
  return colors.filter((color) => !groups.some((g) => g.colors.some((c) => same(c, color))))
}

/** Puts a colour in one group, taking it out of any other. */
export function withColor(groups: ColorGroup[], groupId: string, color: string): ColorGroup[] {
  const name = color.trim()
  if (!name) return groups
  return groups.map((g) => {
    const others = g.colors.filter((c) => !same(c, name))
    return g.id === groupId ? { ...g, colors: [...others, name] } : { ...g, colors: others }
  })
}

export function withoutColor(groups: ColorGroup[], groupId: string, color: string): ColorGroup[] {
  return groups.map((g) => (g.id === groupId ? { ...g, colors: g.colors.filter((c) => !same(c, color)) } : g))
}
