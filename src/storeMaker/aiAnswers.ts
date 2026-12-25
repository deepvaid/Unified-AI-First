// What the AI answered, as it may be used. Every field is checked by itself and laid over the
// brief's own reading or brand: a good field is taken, a bad one is left out, so a broken or
// partial answer still gives a whole result. Nothing the AI says about price, stock, reviews or
// health reaches the merchant from here. Pure.

import { readWeek } from '../bookings/read.ts'
import type { BookingSetup, WeekTime } from '../bookings/setup.ts'
import { cleanHex, paletteFrom, readable } from './colors.ts'
import type { Brand } from './brand.ts'
import { DESCRIPTION_MAX, MAX_PRODUCTS, MAX_STOCK, PRODUCT_NAME_MAX, REMOVES, findProduct, numbersIn, productName, stems, withDigits, type CatalogItem } from './catalog.ts'
import { FEATURES, MAX_DISCOUNT, everyIn, whatFrom, type Feature, type FeatureSaid } from './features.ts'
import { AUDIENCE_MAX, cleanName, type IdeaReading } from './idea.ts'
import { KINDS, SHOP_KINDS, type Corner, type ShopKind } from './looks.ts'
import { ART_SHAPES, shapeFor, shapeNamed } from './productArt.ts'
import { themeFonts } from '../storefront/themeSections.ts'
import { limitOf, type HomeLayout } from './home.ts'
import { cleanWords, isAddedKind, type PageView, type StoreEdit } from './storeEdits.ts'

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
const CLAIM = /\b(cures?|heals?|treats? (?:your|any|the)|clinically|proven|certified|award[- ]winning|guaranteed?|doctor|fda|organic|vegan|cruelty[- ]free|carbon[- ]neutral|health(?:y|ier)|nutritious|hypoallergenic|sustainab\w+|eco[- ]friendly|non[- ]toxic|chemical[- ]free|locally|hand[- ]?(?:made|crafted)|natural(?:ly)?|best[- ]selling|#1|number one|\d[\d,.]*\+? (?:customers|reviews|people|happy)|free shipping|\d+ ?% off)\b/i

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


/** Every word that names the product is one the merchant used: the AI may tidy a name, not think of a product. */
const mentions = (text: string, name: string): boolean => {
  const said = stems(text)
  const own = stems(name)
  return own.length > 0 && own.some((word) => word.length > 2 && said.includes(word))
}

/**
 * The AI's catalog over the one the rules read. It may write a description, tell a drawing, and
 * follow a message the rules could not (`follow`); a price or a count is taken only when that
 * number is in the merchant's message, and a product only when they named it.
 */
export function mergeCatalog(items: readonly CatalogItem[], raw: unknown, { message, own, kind, id, follow }: { message: string; own: string; kind: ShopKind; id: (n: number) => string; follow: boolean }): CatalogItem[] {
  if (!isRaw(raw) || !Array.isArray(raw.products)) return [...items]
  const numbers = new Set(numbersIn(message))
  const said = (value: unknown, whole = false): number | null => (typeof value === 'number' && value > 0 && value < MAX_STOCK && numbers.has(value) && (!whole || Number.isInteger(value)) ? value : null)
  let list = items.map((item) => ({ ...item }))
  for (const answer of raw.products.slice(0, MAX_PRODUCTS)) {
    if (!isRaw(answer)) continue
    const name = line(answer.name, PRODUCT_NAME_MAX)
    let item = list.find((each) => each.id === answer.id) ?? (name ? findProduct(list, name) : undefined)
    if (item && follow && answer.remove === true && REMOVES.test(message) && mentions(message, item.name)) {
      const gone = item.id
      list = list.filter((each) => each.id !== gone && !each.parts?.includes(gone))
      continue
    }
    if (!item) {
      if (!follow || !name || !mentions(message, name) || list.length >= MAX_PRODUCTS) continue
      item = { id: id(list.length), name: productName(name), description: '', price: null, stock: null, option: null, photoIds: [], art: shapeFor(name, kind) }
      list.push(item)
    }
    if (item.parts) continue
    // Da Vinci's own start, given the name the merchant used: "Soy Candle" is their Lavender Candle.
    if (follow && item.guess && name && productName(name) !== item.name && mentions(message, name)) {
      item.name = productName(name)
      item.art = shapeFor(name, kind)
      item.guess = false
    }
    const price = said(answer.price)
    const stock = said(answer.stock, true)
    if (follow && price !== null) item.price = price
    if (follow && stock !== null && stock !== price) item.stock = stock
    if (follow && (price !== null || stock !== null)) item.guess = false
    const isNew = !item.description
    const description = honest(answer.description, DESCRIPTION_MAX, own)
    // A number in a description is a claim of its own: a size, a weight, a count.
    if (description && (!item.description || follow) && numbersIn(description).every((number) => numbersIn(own).includes(number))) item.description = description
    const art = oneOf(answer.art, ART_SHAPES)
    // The name decides where it can: the AI only tells the drawing of a thing the rules have no word for.
    // Only the first time: the matches do not change shape because a diffuser came in.
    if (isNew && art && art !== 'set' && !shapeNamed(item.name)) item.art = art
  }
  return list
}

/** What the AI made of a request in free words: what it is about, the changes to the page, and what it asks for that cannot be done. */
export interface EditReading {
  about: 'page' | 'brand' | 'products' | 'feature' | 'other'
  edits: StoreEdit[]
  missing: string | null
}

/**
 * The AI's changes to the page, each held to the closed list: a place or part that is there, words
 * that fit, and no claim the merchant did not make.
 */
export function mergeEdits(raw: unknown, { view, layout, own }: { view: PageView; layout: HomeLayout; own: string }): EditReading {
  if (!isRaw(raw)) return { about: 'other', edits: [], missing: null }
  const about = oneOf(raw.about, ['page', 'brand', 'products', 'feature', 'other'] as const) ?? 'other'
  const known = [...view.parts, ...layout.hidden]
  const words = (value: unknown, place: string) => { const said = honest(value, limitOf(place), own); return said ? cleanWords(said, place) : '' }
  const edits = about !== 'page' || !Array.isArray(raw.edits) ? [] : raw.edits.slice(0, 4).flatMap((edit): StoreEdit[] => {
    if (!isRaw(edit)) return []
    const part = typeof edit.part === 'string' && known.includes(edit.part) ? edit.part : null
    const other = typeof edit.other === 'string' && view.parts.includes(edit.other) && edit.other !== part ? edit.other : null
    switch (edit.do) {
      case 'words': {
        const place = typeof edit.place === 'string' && (edit.place in view.words) ? edit.place : null
        const text = place && words(edit.text, place)
        return place && text && text !== view.words[place] ? [{ do: 'words', place, text }] : []
      }
      case 'add': {
        if (!isAddedKind(edit.kind)) return []
        const title = words(edit.title, 'story.title')
        const text = words(edit.text, 'story.text')
        return [{ do: 'add', kind: edit.kind, ...(title && { title }), ...(text && { text }), ...(other && (edit.to === 'before' || edit.to === 'after') && { near: { side: edit.to, key: other } }) }]
      }
      case 'remove': return part ? [{ do: 'remove', key: part }] : []
      case 'show': return edit.part === 'names' || (part && layout.hidden.includes(part)) ? [{ do: 'show', key: edit.part as string }] : []
      case 'move': {
        if (!part) return []
        if (other && (edit.to === 'before' || edit.to === 'after')) return [{ do: 'move', key: part, to: { side: edit.to, key: other } }]
        const to = oneOf(edit.to, ['top', 'bottom', 'up', 'down'] as const)
        return to ? [{ do: 'move', key: part, to }] : []
      }
      default: return []
    }
  })
  const missing = line(raw.missing, 40)?.replace(/[.!]+$/, '') ?? null
  return { about, edits, missing: missing && !/^none$/i.test(missing) ? missing : null }
}

/** What the AI made of a request about a feature, in the shape the rules read it in. */
export interface FeatureReading { feature: Feature | null; off: boolean; said: FeatureSaid }

/**
 * The AI's reading of a feature, held to the merchant's message: a number, a day or a question that
 * is not in it is left out, and asked for instead.
 */
export function mergeFeature(raw: unknown, { message, own, catalog, now }: { message: string; own: string; catalog: readonly CatalogItem[]; now?: BookingSetup }): FeatureReading {
  const answer = isRaw(raw) && isRaw(raw.feature) ? raw.feature : {}
  const feature = oneOf(answer.name, FEATURES)
  const said: FeatureSaid = {}
  if (!feature) return { feature, off: false, said }
  const small = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
  const words = withDigits(message).replace(new RegExp(`\\b(?:${small.join('|')})\\b`, 'gi'), (word) => String(small.indexOf(word.toLowerCase()) + 1))
  const numbers = numbersIn(words)
  const week = readWeek(line(answer.when, 400) ?? '', { loose: true })
  const there = (slot: WeekTime) => !!now?.week.some((each) => each.day === slot.day && each.time === slot.time)
  // "Friday around six" is a time, so it is not how many people fit as well. A time that was there already is not from this message.
  const hours = new Set(week.week.filter((slot) => !there(slot)).map(({ time }) => Number(time.slice(0, 2)) % 12 || 12))
  const given = (value: unknown): number | undefined => (typeof value === 'number' && value > 0 && numbers.filter((number) => number === value).length > (hours.has(value) ? 1 : 0) ? value : undefined)

  const what = whatFrom(line(answer.what, 40) ?? '')
  if (what && stems(what).some((word) => stems(message).includes(word))) said.what = what
  const about = honest(answer.about, 240, own)
  if (about) said.about = about
  const people = given(answer.people)
  if (people && Number.isInteger(people)) said.seats = people
  const price = given(answer.price)
  if (price) said.price = price
  else if (answer.price === 0 && /\b(?:free|charge|nothing|pay)\b/i.test(message)) said.price = null
  if (typeof answer.minutes === 'number' && answer.minutes >= 5 && answer.minutes <= 1440 && (numbers.includes(answer.minutes) || /\bh(?:ou)?rs?\b/i.test(message))) said.minutes = Math.round(answer.minutes)
  const phone = oneOf(answer.phone, ['off', 'optional', 'required'] as const)
  if (phone && /\b(?:phone|mobile|number|call)\b/i.test(message)) said.phone = phone
  const question = line(answer.question, 80)
  if (question && /\b(?:ask|know|tell|question|form)\b/i.test(message)) said.question = question
  const run = /\d\s*(?:-|–|to|until|till)\s*\d|\bbetween\b/i.test(words)
  const spoken = ({ time }: { time: string }) => run || (time === '12:00' && /\b(?:noon|midday|12)\b/i.test(words)) || numbers.some((number) => Math.floor(number) % 12 === Number(time.slice(0, 2)) % 12)
  const times = week.week.filter((slot) => there(slot) || spoken(slot))
  if (times.length && !(now && times.length === now.week.length && times.every(there))) said.week = times
  if (week.days.length) said.days = week.days
  const discount = given(answer.discount)
  if (discount && discount <= MAX_DISCOUNT) said.discount = discount
  const every = everyIn(line(answer.every, 120) ?? '')
  if (every.length && /\b(?:weeks?|months?|weekly|monthly|fortnight(?:ly)?|quarter(?:ly)?|year(?:ly)?)\b/i.test(message)) said.every = every
  const named = Array.isArray(answer.products) ? catalog.filter((item) => !item.parts && (answer.products as unknown[]).some((name) => typeof name === 'string' && name.toLowerCase() === item.name.toLowerCase())) : []
  if (named.length && named.length < catalog.filter((item) => !item.parts).length) said.itemIds = named.map((item) => item.id)
  return { feature, off: answer.do === 'remove', said }
}
