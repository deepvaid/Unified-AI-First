// What can be changed of a product without opening its form: its price, and whether shoppers see it. Da Vinci's jobs
// change these, and the demo company's own products keep them for the day. Pure, so node:test runs it.

export interface ProductChange {
  price?: string
  /** The crossed-out price beside it; empty for none. */
  compareAtPrice?: string
  /** The prices of its sizes and colors, by variant id. */
  variantPrices?: Record<string, string>
  publishStatus?: 'Draft' | 'Published'
  /** Out of the store, and still published. */
  hidden?: boolean
}

/** The part of a product this reads and writes. A commerce `Product` satisfies it. */
export interface Changeable {
  price: string
  compareAtPrice: string
  publishStatus: 'Draft' | 'Published'
  hiddenFromStorefront?: boolean
  detail?: { variantsList: Array<{ id: number; price: string }> }
}

/** Where the product stands: only what `like` names, or all of it. */
export function standingOf(product: Changeable, like?: ProductChange): ProductChange {
  const now: Required<ProductChange> = {
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    variantPrices: Object.fromEntries((product.detail?.variantsList ?? []).map(({ id, price }) => [String(id), price])),
    publishStatus: product.publishStatus,
    hidden: !!product.hiddenFromStorefront,
  }
  if (!like) return now
  return Object.fromEntries((Object.keys(like) as (keyof ProductChange)[]).map((key) => [key, key === 'variantPrices' ? Object.fromEntries(Object.keys(like.variantPrices!).map((id) => [id, now.variantPrices[id]])) : now[key]]))
}

/** Whether the product is still as `change` left it: what was done since is never undone with it. */
export const standsAs = (product: Changeable, change: ProductChange): boolean => JSON.stringify(standingOf(product, change)) === JSON.stringify(change)

export function applyProductChange(product: Changeable, { variantPrices = {}, hidden, ...rest }: ProductChange): void {
  Object.assign(product, rest)
  for (const variant of product.detail?.variantsList ?? []) if (variantPrices[variant.id] !== undefined) variant.price = variantPrices[variant.id]!
  // Shown is kept as no key at all, as the seeds have it.
  if (hidden) product.hiddenFromStorefront = true
  else if (hidden === false) delete product.hiddenFromStorefront
}

/** What was changed of the demo company's products on one day, by product id. */
export interface SampleProducts { day: string; products: Record<string, ProductChange> }
export function isSampleProducts(value: unknown): value is SampleProducts {
  const saved = value as SampleProducts | null
  return typeof saved?.day === 'string' && !!saved.products && typeof saved.products === 'object'
    && Object.values(saved.products).every((change) => !!change && Number.isFinite(Number.parseFloat(change.price ?? '')) && typeof change.compareAtPrice === 'string' && /^(?:Draft|Published)$/.test(change.publishStatus ?? ''))
}
