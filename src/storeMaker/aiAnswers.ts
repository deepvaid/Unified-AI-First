// What the AI answered, as it may be used. Every field is checked by itself and laid over the
// brief's own reading or brand: a good field is taken, a bad one is left out, so a broken or
// partial answer still gives a whole result. Nothing the AI says about price, stock, reviews or
// health reaches the merchant from here. Pure.

import { cleanHex, paletteFrom, readable } from './colors.ts'
import type { Brand } from './brand.ts'
import { AUDIENCE_MAX, cleanName, type IdeaReading } from './idea.ts'
import { KINDS, SHOP_KINDS, type Corner } from './looks.ts'
import { themeFonts } from '../storefront/themeSections.ts'

/** The faces a brand can be set in: the store themes' own, without the browser's plain one. */
export const BRAND_FONTS: readonly string[] = themeFonts.filter((font) => font !== 'system-ui')

type Raw = Record<string, unknown>
const isRaw = (value: unknown): value is Raw => !!value && typeof value === 'object' && !Array.isArray(value)

/** One line of the AI's text: no markup, no line breaks, within `max`; null when empty or too long to be what was asked. */
export function line(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const text = value.replace(/<[^>]*>/g, '').replace(/[<>{}[\]\\`*#]/g, '').replace(/\s+/g, ' ').trim()
  return text && text.length <= max && !/^(?:null|none|n\/a|unknown|undefined)$/i.test(text) ? text : null
}

/** Claims a store cannot make on a machine's word: cures, certificates, awards, numbers of customers. */
const CLAIM = /\b(cures?|heals?|treats? (?:your|any|the)|clinically|proven|certified|award[- ]winning|guaranteed?|doctor|fda|organic|vegan|cruelty[- ]free|carbon[- ]neutral|best[- ]selling|#1|number one|\d[\d,.]*\+? (?:customers|reviews|people|happy)|free shipping|\d+ ?% off)\b/i

/** A line that makes no claim the merchant did not make themselves. */
function honest(value: unknown, max: number, own: string): string | null {
  const text = line(value, max)
  const claim = text && CLAIM.exec(text)?.[0]
  return text && (!claim || own.toLowerCase().includes(claim.toLowerCase())) ? text : null
}

const oneOf = <T extends string>(value: unknown, list: readonly T[]): T | null => (list as readonly unknown[]).includes(value) ? (value as T) : null

const lines = (value: unknown, max: number, own: string): string[] =>
  Array.isArray(value) ? [...new Set(value.map((each) => honest(each, max, own)).filter((each): each is string => !!each))].slice(0, 3) : []

export interface IdeaAnswer extends IdeaReading {
  names: string[]
  buyers: string[]
}

/**
 * The AI's reading of the first message over the plain one. What the merchant said outright
 * wins: a name, an audience or a feel found in their words is never replaced, and one the AI
 * reports that is not in their words is not taken for theirs.
 */
export function mergeIdea(own: IdeaReading, raw: unknown, idea: string): IdeaAnswer {
  if (!isRaw(raw)) return { ...own, names: [], buyers: [] }
  const said = idea.toLowerCase()
  const name = cleanName(raw.name)
  const audience = line(raw.audience, AUDIENCE_MAX)
  const names = lines(raw.names, 28, idea).map(cleanName).filter((each): each is string => !!each)
  return {
    name: own.name ?? (name && said.includes(name.toLowerCase()) ? name : null),
    kind: own.kind === 'general' ? oneOf(raw.kind, SHOP_KINDS) ?? own.kind : own.kind,
    // The merchant's own words for it, where the rules found them.
    product: own.product && own.product !== KINDS[own.kind].goods ? own.product : honest(raw.product, 60, idea)?.replace(/[.!]+$/, '') ?? own.product,
    // Taken as the merchant's only when they spoke of someone.
    audience: own.audience ?? (audience && /\bfor\b/i.test(idea) && audience.toLowerCase().split(/\W+/).filter((word) => word.length > 3).some((word) => said.includes(word)) ? audience : null),
    feel: own.feel,
    names,
    buyers: lines(raw.buyers, 80, idea),
  }
}

const CORNERS: readonly Corner[] = ['sharp', 'soft', 'round']

/**
 * The AI's brand over the one the rules made. `keepColors`: the merchant's photos or words
 * decided the colours, and the AI may not change them.
 */
export function mergeBrand(base: Brand, raw: unknown, own: string, { keepColors = false } = {}): Brand {
  if (!isRaw(raw)) return base
  const main = cleanHex(raw.main)
  const pop = cleanHex(raw.pop)
  const soft = cleanHex(raw.soft)
  // The colours sent back as they were are no change: working them out again would move the page and the words.
  const same = main === base.palette.main && (!pop || pop === base.palette.pop) && (!soft || soft === base.palette.soft)
  const palette = keepColors || !main || same ? base.palette : readable({ ...paletteFrom(main, pop), ...(pop && { pop }), ...(soft && { soft }) })
  const heading = oneOf(raw.headingFont, BRAND_FONTS)
  const body = oneOf(raw.bodyFont, BRAND_FONTS)
  return {
    ...base,
    palette,
    tagline: honest(raw.tagline, 64, own) ?? base.tagline,
    feel: line(raw.feel, 60) ?? base.feel,
    voice: line(raw.voice, 140) ?? base.voice,
    says: honest(raw.says, 90, own) ?? base.says,
    avoids: line(raw.avoids, 90) ?? base.avoids,
    headingFont: heading ?? base.headingFont,
    // A display face is no face for a paragraph.
    bodyFont: body && !['Fredoka', 'Instrument Serif', 'Barlow Condensed', 'Bricolage Grotesque', 'Fraunces', 'Inconsolata'].includes(body) ? body : base.bodyFont,
    corner: oneOf(raw.corner, CORNERS) ?? base.corner,
  }
}

/** A change the AI made to a brand, and what it says it did; null when it changed nothing or answered nothing. */
export function mergeChange(brand: Brand, raw: unknown, own: string): { brand: Brand; said: string } | null {
  if (!isRaw(raw)) return null
  const name = cleanName(raw.name)
  const next = { ...mergeBrand(brand, raw, own), name: name && own.toLowerCase().includes(name.toLowerCase()) ? name : brand.name }
  if (JSON.stringify(next) === JSON.stringify(brand)) return null
  const recolored = next.palette !== brand.palette && JSON.stringify(next.palette) !== JSON.stringify(brand.palette)
  return { brand: { ...next, source: recolored ? 'words' : brand.source }, said: honest(raw.said, 220, own) ?? 'Done. Here is the new version.' }
}

