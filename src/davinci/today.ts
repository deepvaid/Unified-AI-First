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
  /** Tickets that are new or open, as the page counts them. The team can have answered one of those. */
  toAnswer: number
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
  /** The same for a page that takes more than `show`: "status=New&status=Open". */
  query?: string
  /** Asked instead of opening the page, where the page counts something else (Inventory lists every size and color). */
  ask?: string
}

/** What pressing a row does, as a card's action: "open:<place>?show=returns" or "ask:<question>". */
export const todayAct = (row: TodayRow): string => {
  const query = row.query ?? (row.show ? `show=${row.show}` : '')
  return row.ask ? `ask:${row.ask}` : `open:${row.placeId}${query ? `?${query}` : ''}`
}

/** What Sales Orders can be opened on. */
export type OrdersShown = 'to-ship' | 'returns' | 'unpaid'

const WORDS: Record<keyof TodayCounts, { one: string; many: string; placeId: string; show?: OrdersShown; query?: string; ask?: string }> = {
  toSend: { one: 'order to ship', many: 'orders to ship', placeId: 'commerce/orders/sales-orders', show: 'to-ship' },
  returns: { one: 'return to look at', many: 'returns to look at', placeId: 'commerce/orders/sales-orders', show: 'returns' },
  paymentDue: { one: 'order waiting for payment', many: 'orders waiting for payment', placeId: 'commerce/orders/sales-orders', show: 'unpaid' },
  toAnswer: { one: 'ticket new or open', many: 'tickets new or open', placeId: 'service/tickets', query: 'status=New&status=Open' },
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

/**
 * The answer to "What needs my attention?", counted by the app. The card under it lists every count, so the words
 * say only where to begin; aloud, with no card to look at, all of them are said.
 */
export function todayAnswer(rows: readonly TodayRow[], oldestToSend: string | null): { reply: string; speech: string } {
  const [first] = rows
  if (!first) return { reply: 'Nothing is waiting for you right now.', speech: 'Nothing is waiting for you right now.' }
  const count = first.count.toLocaleString('en-US')
  const one = first.count === 1
  const start = {
    toSend: `${count} ${one ? 'order is' : 'orders are'} waiting to ship${oldestToSend ? `, ${one ? 'since' : 'the oldest since'} ${oldestToSend}` : ''}.`,
    returns: `Start with the ${one ? 'return' : `${count} returns`} to look at.`,
    paymentDue: `Start with the ${one ? 'order' : `${count} orders`} waiting for payment.`,
    low: `${count} ${one ? 'product is' : 'products are'} running low.`,
    toAnswer: `${count} ${one ? 'ticket is' : 'tickets are'} new or open.`,
  }[first.id]
  const others = rows.slice(1).map((row) => `${row.count.toLocaleString('en-US')} ${row.label}`)
  const last = others.pop()
  return {
    reply: first.id === 'toSend' && rows.length > 1 ? `Start with the orders: ${start}` : start,
    speech: last ? `${start} There ${rows[1]!.count === 1 ? 'is' : 'are'} also ${others.length ? `${others.join(', ')} and ${last}` : last}.` : start,
  }
}
