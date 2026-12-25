// What the browser keeps of the stores being made, one record per account. Read back with care:
// another version of the app, or a person, may have written it. Pure: the storage is passed in.

import { NO_STORE_YET, STAGES, coreOf, numbered, type StoreBrief, type StoreCore } from './brief.ts'
import { CURRENCIES, type CatalogItem } from './catalog.ts'
import { isBookingSetup } from '../bookings/setup.ts'
import { FEATURES, type StoreFeatures } from './features.ts'
import { ADDED_KINDS } from './home.ts'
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
function upToDate(value: unknown): unknown {
  if (!value || typeof value !== 'object') return value
  const brief = { catalog: [], currency: 'USD', offer: null, ...NO_STORE_YET, ...value } as unknown as StoreBrief
  // Cores kept before a store could take bookings have no features.
  const whole = (core: StoreCore | null) => (core && typeof core === 'object' ? { ...core, features: core.features ?? {} } : core)
  if (brief.shown) return { ...brief, shown: whole(brief.shown), live: whole(brief.live), changes: Array.isArray(brief.changes) ? brief.changes.map((change) => ({ ...change, before: whole(change?.before) })) : brief.changes }
  // A store made before changes were kept: what it shows, and once open what shoppers have, is the brief as it stands.
  if (!brief.store || !brief.brand || !Array.isArray(brief.catalog)) return brief
  const shown = coreOf(brief)
  const open = Array.isArray(brief.done) && brief.done.includes('store')
  return { ...brief, shown, live: open ? shown : null, numbers: numbered(brief.catalog, {}), asking: open ? 'change' : brief.asking }
}

const isWords = (value: unknown): boolean => !!value && typeof value === 'object' && !Array.isArray(value) && Object.values(value).every(text)
function isLayout(value: unknown): boolean {
  const layout = value as StoreBrief['layout'] | null
  return !!layout && (layout.order === null || (Array.isArray(layout.order) && layout.order.every(text))) && Array.isArray(layout.hidden) && layout.hidden.every(text)
    && Array.isArray(layout.added) && layout.added.every((part) => [part?.key, part?.title, part?.text].every(text) && (ADDED_KINDS as readonly unknown[]).includes(part.kind)
      && (part.rows === undefined || (Array.isArray(part.rows) && part.rows.every((row) => text(row?.title) && text(row.text)))))
}
const isPercent = (value: unknown): boolean => typeof value === 'number' && value >= 0 && value <= 100
function isFeatures(value: unknown): value is StoreFeatures {
  const features = value as StoreFeatures | null
  if (!features || typeof features !== 'object') return false
  const { booking, subscribe, trade } = features
  return (booking === undefined || isBookingSetup(booking))
    && (subscribe === undefined || (isPercent(subscribe.discount) && Array.isArray(subscribe.every) && subscribe.every.length > 0 && subscribe.every.every((each) => Number.isInteger(each?.count) && (each.unit === 'week' || each.unit === 'month'))
      && (subscribe.itemIds === null || (Array.isArray(subscribe.itemIds) && subscribe.itemIds.every(text)))))
    && (trade === undefined || (isPercent(trade.discount) && typeof trade.minOrder === 'number' && typeof trade.approvedOnly === 'boolean'))
}
const isAdding = (value: unknown): boolean => value === null || ((adding) => (adding.feature === null || FEATURES.includes(adding.feature!)) && !!adding.said && typeof adding.said === 'object')(value as NonNullable<StoreBrief['adding']>)
function isCore(value: unknown): value is StoreCore {
  const core = value as StoreCore | null
  return !!core && isBrand(core.brand) && Array.isArray(core.catalog) && core.catalog.every(isItem) && isWords(core.words) && isLayout(core.layout) && isFeatures(core.features)
}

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
    && isWords(brief.words) && isLayout(brief.layout) && isFeatures(brief.features) && isAdding(brief.adding) && !!brief.numbers && Object.values(brief.numbers).every(Number.isInteger)
    && (brief.shown === null || isCore(brief.shown)) && (brief.live === null || isCore(brief.live))
    && Array.isArray(brief.changes) && brief.changes.every((change) => text(change?.id) && text(change.asked) && isCore(change.before))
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
