// Which products a web store sells, and how a product's price reads on a card.
// Pure rules: no Vue, no Pinia, no `@/` imports, so `npm run test:storefront` runs them in Node.

import { validUnits } from '../commerce/stocktake.ts'

/** The fields these rules read. A commerce `Product` satisfies it. */
export interface CatalogProduct {
  publishStatus: string
  price: string
  /** Sales channels this product is assigned to. Absent: it belongs to the account's shared catalogue. */
  channelIds?: string[]
  /** Never listed, searched or shown to shoppers: a refill that only renewals send. The admin still lists it. */
  hiddenFromStorefront?: boolean
  detail?: { variantsList: { price: string }[] }
}

/**
 * The published products a store's shoppers see, without the ones hidden from
 * the storefront (a refill that only renewals send).
 *
 * A store that has products assigned to it sells only those. A store with none
 * sells the shared catalogue: every product that is assigned to no store. So a
 * product seeded for one store never shows up in another.
 */
export function catalogFor<T extends CatalogProduct>(products: T[], channelId: string, ownOnly = false): T[] {
  const assigned = products.filter((p) => p.channelIds?.includes(channelId))
  // A store that can take a theme sells only its own products: a blank one sells nothing yet.
  const pool = assigned.length || ownOnly ? assigned : products.filter((p) => !p.channelIds?.length)
  return pool.filter((p) => p.publishStatus === 'Published' && !p.hiddenFromStorefront)
}

/** True when the variants don't all cost the same, so a card shows "From" before the lowest price. */
export function hasPriceRange(product: CatalogProduct): boolean {
  const prices = new Set((product.detail?.variantsList ?? []).map((v) => Number.parseFloat(v.price)).filter(Number.isFinite))
  return prices.size > 1
}

/** The lowest variant price as a decimal string; the product's own price when it has no variants. */
export function lowestPrice(product: CatalogProduct): string {
  const prices = (product.detail?.variantsList ?? []).map((v) => Number.parseFloat(v.price)).filter(Number.isFinite)
  return prices.length ? Math.min(...prices).toFixed(2) : product.price
}

// ── Product form rules ───────────────────────────────────────────────────────

/** The stores that have products of their own, by sales channel id, in the order they first appear. */
export function storesWithOwnCatalogue(products: Pick<CatalogProduct, 'channelIds'>[]): string[] {
  return [...new Set(products.flatMap((p) => p.channelIds ?? []))]
}

/**
 * The stores behind the sales channels picked on a product form. None: the
 * product stays in the shared catalogue, as every product did before.
 */
export function channelIdsFor(picked: string[], stores: { id: string; name: string }[]): string[] {
  return stores.filter((store) => picked.includes(store.name)).map((store) => store.id)
}

/** The fields the stock rules read. A commerce `ProductVariant` satisfies it. */
export interface StockVariant {
  manageInventory: boolean
  allowBackorder: boolean
  /** On-hand counts by location name. */
  stock: Record<string, number>
}

/** Units on hand across every location, counting only the variants whose stock is tracked. */
export function totalStock(variants: StockVariant[]): number {
  return variants
    .filter((v) => v.manageInventory)
    .reduce((total, v) => total + Object.values(v.stock).reduce((sum, qty) => sum + (Number(qty) || 0), 0), 0)
}

/** A shopper can buy it: there is stock, or a variant is sold without tracking stock or on backorder. */
export function isAvailable(product: { inventory: number; detail?: { variantsList: StockVariant[] } }): boolean {
  if (product.inventory > 0) return true
  return (product.detail?.variantsList ?? []).some((v) => !v.manageInventory || v.allowBackorder)
}

/** `primary` leads and the product's other collections stay. Without a primary nothing changes. */
export function withPrimaryCollection(collections: string[], primary: string): string[] {
  return primary ? [primary, ...collections.filter((c) => c !== primary)] : collections
}

/** What is wrong with a price or a cost as typed, or null. Empty is allowed: "There is no price yet." is only a notice. */
export function amountProblem(value: string | number | null | undefined, what: 'price' | 'cost'): string | null {
  const text = String(value ?? '').trim()
  const amount = Number(text)
  return text === '' || (Number.isFinite(amount) && amount >= 0) ? null : `Enter a ${what} of 0 or more`
}

/** What is wrong with a count of units as typed, or null. Backorders sell past 0 but never count below it, as in the stock ledger. */
export function unitsProblem(value: string | number | null | undefined): string | null {
  const text = String(value ?? '').trim()
  return text === '' || validUnits(Number(text)) ? null : 'Enter a whole number, 0 or more'
}

/** A variant as the product form edits it. */
export interface FormVariant extends StockVariant {
  price: string
  costPrice: string
}

/** A price, cost or tracked stock count that can't be saved. */
export function variantProblem(variant: FormVariant): string | null {
  const counts = variant.manageInventory ? Object.values(variant.stock) : []
  return amountProblem(variant.price, 'price') ?? amountProblem(variant.costPrice, 'cost')
    ?? counts.map(unitsProblem).find((problem) => problem !== null) ?? null
}

/** What a shopper would trip over if a product with these variants were published now. */
export function sellNotes(variants: (StockVariant & { price: string })[]): string[] {
  if (!variants.length) return ['There are no variants yet, so shoppers can’t buy this product.']
  const notes: string[] = []
  if (variants.some((v) => !Number(v.price))) {
    notes.push(variants.length > 1 ? 'Some variants have no price yet.' : 'There is no price yet.')
  }
  if (variants.every((v) => v.manageInventory && !v.allowBackorder) && totalStock(variants) === 0) {
    notes.push('There is no stock, so shoppers will see this product as sold out.')
  }
  return notes
}

/** The same for a kit: its components, and how many can be made from their stock. */
export function kitSellNotes(kit: { components: number; price: number; units: number }): string[] {
  if (!kit.components) return ['There are no products in this kit yet, so shoppers can’t buy it.']
  const notes: string[] = []
  if (!(kit.price > 0)) notes.push('There is no price yet.')
  if (kit.units <= 0) notes.push('There isn’t enough stock to make one, so shoppers will see this kit as sold out.')
  return notes
}

/** Why no shopper could buy a product as it is saved, in a word or two ("no price"), or null when they could. */
export function notBuyable(product: {
  price: string
  inventory: number
  type?: string
  components?: readonly unknown[]
  detail?: { hasVariants: boolean; variantsList: (StockVariant & { price: string })[] }
}): string | null {
  const { price, inventory, detail } = product
  if (product.type === 'kit' && !product.components?.length) return 'no products in the kit'
  // Without variants of its own the product is its one variant.
  const own = product.type !== 'kit' && detail && (detail.hasVariants || detail.variantsList.length > 0)
  const variants = own ? detail.variantsList : [{ price, manageInventory: true, allowBackorder: false, stock: { all: inventory } }]
  if (!variants.length) return 'no variants'
  const priced = variants.filter((v) => Number(v.price) > 0)
  if (!priced.length) return 'no price'
  return priced.some((v) => !v.manageInventory || v.allowBackorder || totalStock([v]) > 0) ? null : 'no stock'
}
