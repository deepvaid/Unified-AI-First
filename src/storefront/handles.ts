// URL handles, the one rule for them. Pure, so the demo store blueprints write
// their links with the same rule the storefront reads them by, and Node can test it.

import type { Product } from '../stores/useCommerce.ts'

/** Slugify a title into a URL handle (lowercase, hyphenated). */
export function toHandle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

type Handled = Pick<Product, 'name' | 'id' | 'handle'>

/** `/products/<handle>`: the handle the merchant gave it, else `<name>-<id>`, whose id keeps the link working if the product is renamed. */
export function productHandle(product: Handled): string {
  return product.handle || `${toHandle(product.name)}-${product.id}`
}

/** What a product keeps for the handle typed on its form: '' when that is empty, or the address it has without one. */
export function ownHandle(typed: string, product: Pick<Product, 'name' | 'id'>): string {
  const handle = toHandle(typed)
  return handle === productHandle({ name: product.name, id: product.id }) ? '' : handle
}

/** The product a link names: the one at that handle, else one that was there before, else the one whose id ends it. */
export function productByHandle<P extends Handled & Pick<Product, 'earlierHandles'>>(products: readonly P[], handle: string): P | undefined {
  const id = Number(/-(\d+)$/.exec(handle)?.[1] ?? Number.NaN)
  return products.find((p) => productHandle(p) === handle)
    ?? products.find((p) => p.earlierHandles?.includes(handle))
    ?? products.find((p) => p.id === id)
}

/** Another product at the address this one would have. */
export function handleTakenBy<P extends Handled>(products: readonly P[], product: Handled): P | undefined {
  const handle = productHandle(product)
  return products.find((p) => p.id !== product.id && productHandle(p) === handle)
}
