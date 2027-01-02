import { computed, inject } from 'vue'
import { quickOrderRows } from '@/b2b/ordering'
import type { QuickOrderRow } from '@/b2b/ordering'
import { qtyProblem } from '@/b2b/quantity'
import type { KeptLine } from '@/b2b/savedLists'
import { money, parseDecimal, sum, zero } from '@/maropay/money'
import type { Money } from '@/maropay/money'
import { priceForQty, quantityProblem, roomFor, unitsToSell } from '@/storefront/cart'
import { describeVariant } from '@/storefront/variants'
import { useCommerceStore } from '@/stores/useCommerce'
import type { Product } from '@/stores/useCommerce'
import { useStorefrontCartStore } from '@/stores/useStorefrontCart'
import { STOREFRONT } from './storefrontContext'
import { storefrontProducts } from './storefrontCatalog'

// Products and quantities a business buyer keeps (a saved list, a repeat order) or pastes, against what the store sells
// them today: the row each one is, its price for that many, and why it cannot be bought as it is.

export type BuyerRow = QuickOrderRow<Product>
export interface BuyerLine { line: KeptLine; row?: BuyerRow; unit: Money; total: Money; problem: string }

export const keyOfLine = ({ productId, variantId }: Pick<KeptLine, 'productId' | 'variantId'>): string => (variantId === undefined ? String(productId) : `${productId}/${variantId}`)
export const lineOfRow = (row: BuyerRow, qty: number): KeptLine => ({ productId: row.product.id, qty, ...(row.variant && { variantId: row.variant.id }) })

export function useBuyerLines() {
  const storefront = inject(STOREFRONT)!
  const commerce = useCommerceStore()
  const cart = useStorefrontCartStore()
  const channelId = computed(() => storefront.channel.value.id)
  const currency = computed(() => storefront.currency.value)
  const rows = computed<BuyerRow[]>(() => quickOrderRows(storefrontProducts(commerce.products, channelId.value)))
  const byKey = computed(() => new Map(rows.value.map((row) => [row.key, row])))

  const optionOf = (row: BuyerRow): string => {
    const variant = row.variant && row.product.detail?.variantsList.find(({ id }) => id === row.variant!.id)
    return variant ? describeVariant(variant, row.product.detail!.options) : ''
  }
  const nameOf = (row: BuyerRow): string => [row.name, optionOf(row)].filter(Boolean).join(', ')
  /** Why this many cannot be bought; '' when they can. What the cart holds already does not count. */
  function problemOf(row: BuyerRow, qty: number): string {
    if (!row.inStock) return 'Out of stock.'
    const item = { productId: row.product.id, ...(row.variant && { variantId: row.variant.id }) }
    return quantityProblem(qty, roomFor([], item, unitsToSell(row.product, row.variant?.id))) || (row.terms ? qtyProblem(row.terms, qty) : '')
  }
  function resolve(line: KeptLine): BuyerLine {
    const row = byKey.value.get(keyOfLine(line))
    if (!row) return { line, unit: zero(currency.value), total: zero(currency.value), problem: 'The store does not sell this to you now.' }
    const unit = parseDecimal(priceForQty(row, line.qty), currency.value) ?? zero(currency.value)
    return { line, row, unit, total: money(unit.amount * (line.qty || 0), currency.value), problem: problemOf(row, line.qty) }
  }
  const totalOf = (lines: readonly BuyerLine[]): Money => sum(lines.filter(({ problem }) => !problem).map(({ total }) => total), currency.value)
  /** Puts what can be bought in the cart; gives back the names of the rest. */
  function addToCart(lines: readonly BuyerLine[]): { added: number; left: string[] } {
    let added = 0
    const left: string[] = []
    for (const { line, row, problem } of lines) {
      if (!row || problem) { left.push(row ? `${nameOf(row)} (${problem.replace(/\.$/, '')})` : 'A product that is no longer sold'); continue }
      const put = cart.add(channelId.value, row.product, line.qty, row.variant ? { variant: row.variant } : undefined)
      added += put.qty
      if (put.why) left.push(`${nameOf(row)} (${put.why.replace(/\.$/, '')})`)
    }
    return { added, left }
  }
  return { storefront, channelId, currency, rows, byKey, optionOf, nameOf, problemOf, resolve, totalOf, addToCart }
}
