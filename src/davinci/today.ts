// What a shop needs from its people today, as short rows: how many, of what, the question that opens it in the
// conversation and the page that lists it. Pure — see tests/davinci/today.test.ts.

export const LOW_STOCK_THRESHOLD = 20 // mirrors useCommerce's stockStatus() chip rule

/** Products with some units left and few of them, all variants together. */
export const lowOnStock = <P extends { status: string; inventory: number }>(products: readonly P[]): P[] =>
  products.filter((product) => product.status !== 'Archived' && product.inventory > 0 && product.inventory < LOW_STOCK_THRESHOLD)

export interface TodayCounts {
  toSend: number
  returns: number
  paymentDue: number
  low: number
}

export interface TodayRow {
  id: keyof TodayCounts
  count: number
  /** What the count is of: "orders to ship". The number is drawn on its own. */
  label: string
  /** The page that lists them: a place's id in places.ts. */
  placeId: string
  /** Which of that page's rows: Sales Orders' `?show=`. */
  show?: OrdersShown
  /** Asked instead of opening the page, where the page counts something else (Inventory lists every size and color). */
  ask?: string
}

/** What pressing a row does, as a card's action: "open:<place>?show=returns" or "ask:<question>". */
export const todayAct = (row: TodayRow): string =>
  row.ask ? `ask:${row.ask}` : `open:${row.placeId}${row.show ? `?show=${row.show}` : ''}`

/** What Sales Orders can be opened on. */
export type OrdersShown = 'to-ship' | 'returns' | 'unpaid'

const WORDS: Record<keyof TodayCounts, { one: string; many: string; placeId: string; show?: OrdersShown; ask?: string }> = {
  toSend: { one: 'order to ship', many: 'orders to ship', placeId: 'commerce/orders/sales-orders', show: 'to-ship' },
  returns: { one: 'return to look at', many: 'returns to look at', placeId: 'commerce/orders/sales-orders', show: 'returns' },
  paymentDue: { one: 'order waiting for payment', many: 'orders waiting for payment', placeId: 'commerce/orders/sales-orders', show: 'unpaid' },
  low: { one: 'product running low', many: 'products running low', placeId: 'products/inventory', ask: 'Which products are running low?' },
}

/** The rows with something in them, the most pressing first. */
export function todayRows(counts: TodayCounts): TodayRow[] {
  return (Object.keys(WORDS) as Array<keyof TodayCounts>)
    .filter((id) => counts[id] > 0)
    .map((id) => {
      const { one, many, ...where } = WORDS[id]
      return { id, count: counts[id], label: counts[id] === 1 ? one : many, ...where }
    })
}
