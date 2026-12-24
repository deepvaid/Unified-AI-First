// What the browser keeps of the stores being made, one record per account. Read back with care:
// another version of the app, or a person, may have written it. Pure: the storage is passed in.

import { STAGES, type StoreBrief } from './brief.ts'
import { CURRENCIES, type CatalogItem } from './catalog.ts'
import { SHOP_KINDS } from './looks.ts'
import { isMadeId } from './madeStores.ts'

export const BRIEFS_KEY = 'mp.store-maker.v1'
/** Briefs kept per account. The oldest goes first: each may hold photos, and the browser's storage is small. */
export const MAX_BRIEFS = 5
/** Photos a brief can hold: about 80 KB each once shrunk. */
export const MAX_BRIEF_PHOTOS = 12

export type BriefStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export const briefsKey = (accountId: string): string => `${BRIEFS_KEY}:${accountId}`

const text = (value: unknown): value is string => typeof value === 'string'
const textOrNull = (value: unknown) => value === null || text(value)

function isBrand(value: unknown): boolean {
  const brand = value as StoreBrief['brand']
  return !!brand && [brand.name, brand.tagline, brand.audience, brand.feel, brand.voice, brand.says, brand.avoids, brand.headingFont, brand.bodyFont].every(text)
    && !!brand.palette && (['main', 'pop', 'soft', 'paper', 'ink'] as const).every((job) => /^#[0-9a-f]{6}$/i.test(brand.palette[job]))
}

const numberOrNull = (value: unknown) => value === null || (typeof value === 'number' && Number.isFinite(value) && value >= 0)

function isItem(value: unknown): value is CatalogItem {
  const item = value as CatalogItem | null
  return !!item && [item.id, item.name, item.description, item.art].every(text) && !!item.name && numberOrNull(item.price) && numberOrNull(item.stock)
    && Array.isArray(item.photoIds) && item.photoIds.every(text)
    && (item.option === null || (text(item.option?.name) && Array.isArray(item.option.values) && item.option.values.every(text)))
    && (item.parts === undefined || (Array.isArray(item.parts) && item.parts.every(text)))
}

/** A brief kept before there were catalogs, or stores, gets an empty one. */
const upToDate = (value: unknown): unknown => (value && typeof value === 'object' ? { catalog: [], currency: 'USD', offer: null, store: null, ...value } : value)

export function isBrief(value: unknown): value is StoreBrief {
  const brief = value as StoreBrief | null
  return !!brief && typeof brief === 'object' && [brief.id, brief.accountId, brief.createdAt, brief.updatedAt, brief.idea, brief.product, brief.wish].every(text)
    && (SHOP_KINDS as readonly unknown[]).includes(brief.kind) && textOrNull(brief.name) && textOrNull(brief.audience)
    && (brief.brand === null || isBrand(brief.brand))
    && Array.isArray(brief.done) && brief.done.every((stage) => STAGES.includes(stage))
    && Array.isArray(brief.settled) && Array.isArray(brief.photoColors)
    && Array.isArray(brief.photos) && brief.photos.every((photo) => text(photo?.id) && text(photo.url) && /^(?:data:image\/|\/storefront\/)/.test(photo.url) && Array.isArray(photo.colors))
    && Array.isArray(brief.ideas?.names) && Array.isArray(brief.ideas.buyers)
    && (brief.store === null || (text(brief.store?.channelId) && isMadeId(brief.store.madeId)))
    && Array.isArray(brief.catalog) && brief.catalog.every(isItem) && (CURRENCIES as readonly unknown[]).includes(brief.currency)
    && Array.isArray(brief.turns) && brief.turns.every((turn) => text(turn?.id) && text(turn.text) && (turn.brand === undefined || isBrand(turn.brand)) && (turn.catalog === undefined || (Array.isArray(turn.catalog) && turn.catalog.every(isItem))))
}

/** An account's briefs, newest first. One that cannot be read is left out. */
export function readBriefs(storage: BriefStorage | undefined, accountId: string): StoreBrief[] {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(briefsKey(accountId)) ?? '[]')
    return Array.isArray(parsed) ? parsed.map(upToDate).filter(isBrief).filter((brief) => brief.accountId === accountId) : []
  } catch {
    return []
  }
}

/** False when the browser refused (storage full or blocked): the page says that a reload will lose it. */
export function writeBriefs(storage: BriefStorage | undefined, accountId: string, briefs: readonly StoreBrief[]): boolean {
  if (!storage) return false
  try {
    if (briefs.length) storage.setItem(briefsKey(accountId), JSON.stringify(briefs))
    else storage.removeItem(briefsKey(accountId))
    return true
  } catch {
    return false
  }
}

/** The list with `brief` first, and no more than are kept. */
export function withBrief(briefs: readonly StoreBrief[], brief: StoreBrief): StoreBrief[] {
  return [brief, ...briefs.filter((each) => each.id !== brief.id)].slice(0, MAX_BRIEFS)
}
