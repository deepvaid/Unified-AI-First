// The brief: what Da Vinci knows about the store a merchant wants, stage by stage, and what
// it still has to ask. "Your brief" on the page is this, drawn. Pure types and rules; the
// words Da Vinci says are in conversation.ts, the brand itself in brand.ts.

import type { Brand } from './brand.ts'
import { suggestSet, withoutPhoto, withoutPrice, type CatalogItem, type Currency, type SetIdea } from './catalog.ts'
import type { Feel, ShopKind } from './looks.ts'
import type { MadeStoreId } from '../storefront/demoStores/types.ts'
import type { Adding, StoreFeatures } from './features.ts'
import { USUAL_LAYOUT, type HomeLayout, type StoreWords } from './home.ts'

/** The three parts of a brief, in order. */
export const STAGES = ['brand', 'catalog', 'store'] as const
export type Stage = (typeof STAGES)[number]
export type StageState = 'done' | 'now' | 'later'

/** What Da Vinci can ask for, in the order it asks. Never two at once. */
export type BrandQuestion = 'goods' | 'name' | 'audience' | 'look' | 'approve'
export type CatalogQuestion = 'products' | 'prices' | 'stock' | 'photos' | 'set' | 'catalog'
/** The store is made: whether to open it; and once it is open, what to change. */
export type StoreQuestion = 'launch' | 'change'
export type Question = BrandQuestion | CatalogQuestion | StoreQuestion

export interface BriefPhoto {
  id: string
  /** The file's name, as the merchant knows it. */
  name: string
  /** A small JPEG data URL: photos are shrunk before they are kept. */
  url: string
  /** The colours it is remembered by, strongest first. */
  colors: string[]
}

export interface Turn {
  id: string
  by: 'merchant' | 'davinci'
  text: string
  /** Photos sent with the message. */
  photoIds?: string[]
  /** The brand as it was when Da Vinci showed it here: a later change leaves this card as it was. */
  brand?: Brand
  /** The store was opened to shoppers with this. */
  opened?: boolean
  /** The part of the page this changed ("hero"), to bring into view. */
  at?: string
  /** The catalog as it was when Da Vinci showed it here. */
  catalog?: CatalogItem[]
}

/** All that decides what the store looks like and sells. The store is built from it, so going back to an earlier one is an undo. */
export interface StoreCore {
  brand: Brand
  catalog: CatalogItem[]
  currency: Currency
  words: StoreWords
  layout: HomeLayout
  /** What it does beyond selling: bookings, subscriptions, business accounts. */
  features: StoreFeatures
}

/** One change to the store, with what it was before. */
export interface StoreChange {
  id: string
  /** What the merchant asked for, in their words: "make it navy and mustard". */
  asked: string
  before: StoreCore
}

/** Changes that can be undone. The oldest goes first. */
export const MAX_CHANGES = 20

export interface StoreBrief {
  id: string
  accountId: string
  createdAt: string
  updatedAt: string
  /** The merchant's first message, as typed. */
  idea: string
  kind: ShopKind
  /** What it sells in a few words: "fizzy energy tablets". Empty until the merchant has said. */
  product: string
  name: string | null
  audience: string | null
  /** The feel the merchant asked for, in words or by a button; null while Da Vinci may choose. */
  feel: Feel | null
  /** What they said about the look, in their own words. The AI reads it; the rules take the feel and colours from it. */
  wish: string
  photos: BriefPhoto[]
  /** The colours found in the photos, strongest first. */
  photoColors: string[]
  /** What Da Vinci offers as answers: names for a shop without one, and who might buy. */
  ideas: { names: string[]; buyers: string[] }
  /** The question waiting for an answer; null while nothing is asked. */
  asking: Question | null
  /** Questions already answered or left to Da Vinci. One is never asked twice. */
  settled: Question[]
  brand: Brand | null
  /** Which look of the list the brand is on, so "Try another look" moves on. */
  lookIndex: number
  /** What the store sells. Da Vinci's own start until the merchant names or prices something. */
  catalog: CatalogItem[]
  /** What the prices are in: the merchant's own sign, dollars until there is one. */
  currency: Currency
  /** The set Da Vinci has offered, while it waits for a yes or a no. */
  offer: SetIdea | null
  /** The store made from this brief: its sales channel, and what it was built from. Null until the catalog is saved. `own`: the empty one the account came with, which deleting the brief empties again. */
  store: { channelId: string; madeId: MadeStoreId; own?: true } | null
  /** The picture at the top of the store, on a brief that comes with one. */
  hero?: string
  words: StoreWords
  layout: HomeLayout
  features: StoreFeatures
  /** A feature Da Vinci is still asking about; null while there is none. */
  adding: Adding | null
  /** Each product's own number in the store, given once: its address and its orders hang on it. */
  numbers: Record<string, number>
  /** What the store beside the conversation is drawn from now. Null until there is a store. */
  shown: StoreCore | null
  /** What shoppers have, once the store is open: `shown` as it was last published. */
  live: StoreCore | null
  /** Since the store was made, or last published. The newest last. */
  changes: StoreChange[]
  /** Words Da Vinci asked for: the place they go ("hero.headline"), or "part" for what a new part is about. */
  wordsFor?: string | null
  done: Stage[]
  turns: Turn[]
}

/** What Da Vinci needs before it can draw a brand. The look is not asked for when photos or words already gave it. */
export function nextQuestion(brief: StoreBrief): Question | null {
  const open = (question: Question) => !brief.settled.includes(question)
  if (!brief.product && open('goods')) return 'goods'
  if (!brief.name && open('name')) return 'name'
  if (!brief.audience && open('audience')) return 'audience'
  if (!brief.brand && !brief.feel && !brief.photoColors.length && open('look')) return 'look'
  if (brief.brand && !brief.done.includes('brand')) return 'approve'
  if (!brief.done.includes('brand')) return null
  if (!brief.done.includes('catalog')) return nextCatalogQuestion(brief)
  return brief.done.includes('store') ? 'change' : 'launch'
}

export const coreOf = (brief: Pick<StoreBrief, 'brand' | 'catalog' | 'currency' | 'words' | 'layout' | 'features'>): StoreCore =>
  ({ brand: brief.brand!, catalog: brief.catalog, currency: brief.currency, words: brief.words, layout: brief.layout, features: brief.features })

const plain = (core: StoreCore) => JSON.stringify([core.brand, core.catalog.map(({ guess: _guess, ...item }) => item), core.currency, core.words, core.layout, core.features.booking, core.features.subscribe, core.features.trade])
export const sameCore = (a: StoreCore, b: StoreCore): boolean => plain(a) === plain(b)

/** The store is open and has changes shoppers do not see yet. */
export const hasDraft = (brief: Pick<StoreBrief, 'live' | 'shown'>): boolean => !!brief.live && !!brief.shown && !sameCore(brief.live, brief.shown)

/** What a new brief has of a store: nothing yet. */
export const NO_STORE_YET: Pick<StoreBrief, 'store' | 'words' | 'layout' | 'features' | 'adding' | 'numbers' | 'shown' | 'live' | 'changes'> =
  { store: null, words: {}, layout: USUAL_LAYOUT, features: {}, adding: null, numbers: {}, shown: null, live: null, changes: [] }

/** The numbers with one for every product that has a price: the next free one for a new product, never one used before. */
export function numbered(catalog: readonly CatalogItem[], numbers: Readonly<Record<string, number>>): Record<string, number> {
  const next = { ...numbers }
  let last = Math.max(0, ...Object.values(next))
  for (const item of catalog) if (item.price !== null) next[item.id] ??= ++last
  return next
}

/** What the catalog still needs: the products, their prices, a count, photos, and then one set to offer. */
export function nextCatalogQuestion(brief: Pick<StoreBrief, 'catalog' | 'settled'>): CatalogQuestion {
  const open = (question: CatalogQuestion) => !brief.settled.includes(question)
  const products = brief.catalog.filter((item) => !item.parts)
  // One product read from a sentence ("soy candles") is a range, not yet a product.
  if (!products.length || (open('products') && products.length === 1 && products[0]!.guess)) return 'products'
  if (open('prices') && withoutPrice(products).length) return 'prices'
  if (open('stock') && products.some((item) => item.stock === null)) return 'stock'
  if (open('photos') && withoutPhoto(brief.catalog).length) return 'photos'
  if (open('set') && products.length === brief.catalog.length && suggestSet(products)) return 'set'
  return 'catalog'
}

/** Where a stage stands: the first one not done is the one being worked on. */
export function stageState(brief: Pick<StoreBrief, 'done'>, stage: Stage): StageState {
  if (brief.done.includes(stage)) return 'done'
  return STAGES.find((each) => !brief.done.includes(each)) === stage ? 'now' : 'later'
}

/** What the brief is called in a list: the shop's name, or what it sells. */
export function briefTitle(brief: Pick<StoreBrief, 'name' | 'product' | 'idea'>): string {
  if (brief.name) return brief.name
  const words = brief.product || brief.idea
  return words.charAt(0).toUpperCase() + words.slice(1)
}
