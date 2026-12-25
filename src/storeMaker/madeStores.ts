// The stores Da Vinci made: what each was made from, kept in this browser so the store can be
// built again on every load, in another tab, in the preview frame and by "Restore original
// store". Each is a blueprint like a demo store's (src/storefront/demoStores/), found by its id
// but never in the theme library. A small index says which version each is at, so a page that
// holds an older one reads it again without parsing every photo on every look-up.
//
// Pure apart from the browser's own storage, which is looked up as it is needed: these stores
// are asked for while the app's stores are still setting up, before anything could hand it in.

import { madeBlueprint } from './blueprint.ts'
import type { Brand } from './brand.ts'
import type { BriefPhoto } from './brief.ts'
import type { CatalogItem, Currency } from './catalog.ts'
import type { StoreFeatures } from './features.ts'
import type { HomeLayout, StoreWords } from './home.ts'
import type { ShopKind } from './looks.ts'
import type { DemoStoreBlueprint, MadeStoreId } from '../storefront/demoStores/types.ts'

/** Everything a store is built from. A copy: the brief may go on changing, or be deleted. */
export interface MadeStore {
  id: MadeStoreId
  /** Goes up each time the store is made again, so every tab builds it again. */
  version: number
  /** ISO date-time it was last made. */
  madeAt: string
  brand: Brand
  kind: ShopKind
  /** What it sells, in the merchant's words. */
  product: string
  catalog: CatalogItem[]
  currency: Currency
  photos: BriefPhoto[]
  /** Absent on a store made before they could be changed: Da Vinci's words, the usual order, numbers in the catalog's order. */
  words?: StoreWords
  layout?: HomeLayout
  features?: StoreFeatures
  numbers?: Record<string, number>
  /** The ways to pay, for an answer that names them. */
  payments?: string[]
  /** The picture at the top of the home page. Absent: the first product's photo, or the products drawn together. */
  hero?: string
}

export const MADE_INDEX_KEY = 'mp.store-maker.made.v1'
export const madeKey = (id: MadeStoreId): string => `${MADE_INDEX_KEY}:${id}`

export const isMadeId = (id: unknown): id is MadeStoreId => typeof id === 'string' && /^made-[a-z0-9_-]{4,40}$/i.test(id)

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
function browser(): Store | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

const held = new Map<MadeStoreId, { made: MadeStore; blueprint: DemoStoreBlueprint }>()

function readIndex(): Record<string, number> {
  try {
    const parsed: unknown = JSON.parse(browser()?.getItem(MADE_INDEX_KEY) ?? '{}')
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, number>) : {}
  } catch {
    return {}
  }
}

function isMade(value: unknown, id: MadeStoreId): value is MadeStore {
  const made = value as MadeStore | null
  return !!made && made.id === id && Number.isInteger(made.version) && !!made.brand?.palette && typeof made.brand.name === 'string' && Array.isArray(made.catalog) && Array.isArray(made.photos)
}

/** What a store was made from, at its newest version; undefined when this browser has no such store. */
function current(id: MadeStoreId): { made: MadeStore; blueprint: DemoStoreBlueprint } | undefined {
  const known = held.get(id)
  const version = readIndex()[id]
  if (version === undefined) {
    held.delete(id)
    return undefined
  }
  if (known?.made.version === version) return known
  try {
    const made: unknown = JSON.parse(browser()?.getItem(madeKey(id)) ?? 'null')
    if (!isMade(made, id)) return undefined
    const entry = { made, blueprint: madeBlueprint(made) }
    held.set(id, entry)
    return entry
  } catch {
    return undefined
  }
}

export const madeStoreOf = (id: MadeStoreId): MadeStore | undefined => current(id)?.made
export const blueprintOfMade = (id: MadeStoreId): DemoStoreBlueprint | undefined => current(id)?.blueprint

/** Keeps what a store is made from. False when the browser refused it (no room): then nothing changed, since a store no other tab or frame could read is not one to show. */
export function saveMade(made: MadeStore): boolean {
  try {
    const storage = browser()
    if (!storage) throw new Error('no storage')
    // The store first, then the index that says it is there: a tab that sees the index can read it.
    storage.setItem(madeKey(made.id), JSON.stringify(made))
    storage.setItem(MADE_INDEX_KEY, JSON.stringify({ ...readIndex(), [made.id]: made.version }))
    held.set(made.id, { made, blueprint: madeBlueprint(made) })
    return true
  } catch {
    return false
  }
}

export function forgetMade(id: MadeStoreId): void {
  held.delete(id)
  try {
    const { [id]: _gone, ...rest } = readIndex()
    browser()?.setItem(MADE_INDEX_KEY, JSON.stringify(rest))
    browser()?.removeItem(madeKey(id))
  } catch {
    /* Nothing was kept, so there is nothing to forget. */
  }
}
