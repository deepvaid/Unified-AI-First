// What a recommendation engine would show in this shop, worked out from what it sold and what it lists. An
// engine that follows each shopper has nothing of its own to show here: a first-time visitor gets the
// fallback Da Vinci advises, the best sellers. Pure: tests/davinci/engineProducts.test.ts.

import { displayName } from './productMatch.ts'

export interface EngineOrder {
  /** "2026-12-24" */
  date: string
  lineItems: readonly { product: string; qty: number }[]
}

export interface EnginePicks {
  names: string[]
  /** The product they were bought with. */
  beside?: string
}

const DAYS = 30
/** How many a card has room for. */
const SHOWN = 4

/** "YYYY-MM-DD" less `days`: read as midnight UTC and written in UTC, so no time zone moves it. */
const daysBefore = (today: string, days: number) => new Date(Date.parse(today) - days * 86_400_000).toISOString().slice(0, 10)

function unitsIn(orders: readonly EngineOrder[]): Map<string, number> {
  const units = new Map<string, number>()
  for (const order of orders) for (const line of order.lineItems) units.set(line.product, (units.get(line.product) ?? 0) + line.qty)
  return units
}

/** Two colors of one product are one product here: the first of them stands for it. */
function oncePerProduct(names: readonly string[], but?: string): string[] {
  const seen = new Set(but ? [displayName(but)] : [])
  return names.filter((name) => !seen.has(displayName(name)) && !!seen.add(displayName(name)))
}

/** `products` are the names the shop lists, oldest first. `today` is the shop's day, "2026-12-25". */
export function engineProducts(engine: string, products: readonly string[], orders: readonly EngineOrder[], today: string): EnginePicks {
  if (engine === 'newest') return { names: oncePerProduct([...products].reverse()).slice(0, SHOWN) }

  const listed = new Set(products)
  const top = (score: Map<string, number>, but?: string) => oncePerProduct([...score]
    .filter(([name, value]) => value > 0 && listed.has(name))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name]) => name), but).slice(0, SHOWN)
  const from = daysBefore(today, DAYS)
  const recent = orders.filter((order) => order.date > from && order.date <= today)
  const sold = unitsIn(recent)

  if (engine === 'trending') {
    const start = daysBefore(today, 2 * DAYS)
    const before = unitsIn(orders.filter((order) => order.date > start && order.date <= from))
    return { names: top(new Map([...sold].map(([name, units]) => [name, units - (before.get(name) ?? 0)]))) }
  }
  if (engine === 'fbt') {
    const [beside] = top(sold)
    if (!beside) return { names: [] }
    const together = new Map<string, number>()
    for (const order of recent) {
      const names = new Set(order.lineItems.map((line) => line.product))
      if (names.delete(beside)) for (const name of names) together.set(name, (together.get(name) ?? 0) + 1)
    }
    return { names: top(together, beside), beside }
  }
  return { names: top(sold) }
}
