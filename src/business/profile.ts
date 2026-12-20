// The demo business, stated once: Scooter Village, a scooter and e-bike shop.
//
// Every page used to state its own size of business: $24,530 a month on the dashboard, $937,151 of
// email revenue, $1.25M on Sales Summary, 62 contacts beside a 45,231-subscriber list. The sample
// data is now generated from these figures (src/business/orders.ts, contacts.ts), and anything that
// cannot be counted from a row reads them from here.
//
// Pure: no imports, so node:test can load it (tests/business/).

// Keep the demo scale independent of merchant edits. Bookings include tax and
// orders subsequently refunded or voided. About 93% reaches net revenue.
export const ANNUAL_REVENUE = 6_000_000
const monthlyBookings = Math.round(ANNUAL_REVENUE * 30 / 365 / 0.93)

export const BUSINESS = {
  name: 'Scooter Village',
  /** Days of order history the app holds: a full year including leap day. */
  historyDays: 366,
  /** Web revenue over the last 30 days, in dollars. In-store sales add about 15% of the total on top. */
  webRevenue30d: Math.round(monthlyBookings * 0.85),
  /** In-store revenue over the last 30 days, in dollars. */
  storeRevenue30d: Math.round(monthlyBookings * 0.15),
  /** The 30 days before were this share of the last 30: the business is growing a little. */
  previousWindowShare: 0.92,
  /** What an average web order comes to; the generator's basket mix is tuned to land near it. */
  averageWebOrder: 200,
  /** Everyone the account knows, and how many of them can be emailed (the Master Subscriber List). */
  contacts: 54_000,
  subscribers: 45_231,
  /**
   * Visits to the shop's own storefront over the last 30 days (src/business/traffic.ts spreads them
   * over the days). The Online Store's orders ÷ visits is the conversion rate, about 1.2%: a little
   * under half the web orders come through marketplaces, which have no storefront visit.
   */
  visits30d: 92_000,
  /**
   * What the shop spent on ads over the last 30 days, by the source that brings those orders
   * (src/business/attribution.ts): about 7% of web revenue. The 30 days before were lower by
   * `previousWindowShare`, as revenue was.
   */
  adSpend30d: { 'Paid search': 18_500, Social: 13_000 },
  /**
   * What sending one web order costs the shop, label and box together, in dollars. Nobody has it per
   * order, so the Profit report starts from this figure and marks it an estimate until the merchant
   * sets their own (src/profit/).
   */
  shippingCostPerOrder: 9.2,
} as const

/** Total revenue over the last 30 days: web and in-store. */
export const REVENUE_30D = BUSINESS.webRevenue30d + BUSINESS.storeRevenue30d

/** The sources an ad budget pays for. */
export type PaidSource = keyof typeof BUSINESS.adSpend30d
export const PAID_SOURCES = Object.keys(BUSINESS.adSpend30d) as PaidSource[]

/** Ad spend on `source` over a 30-day window: 0 is the last 30 days, 1 the 30 before. */
export function adSpend(source: PaidSource, windowsAgo: 0 | 1 = 0): number {
  return Math.round(BUSINESS.adSpend30d[source] * (windowsAgo === 0 ? 1 : BUSINESS.previousWindowShare))
}

/**
 * Ad spend per source over the days `from` (inclusive) to `to` (exclusive) days ago: each day carries a
 * thirtieth of its 30-day window's spend, so the two whole windows come to adSpend().
 */
export function adSpendBetween(from: number, to: number): Record<PaidSource, number> {
  const spend = {} as Record<PaidSource, number>
  for (const source of PAID_SOURCES) {
    let total = 0
    for (let daysAgo = Math.max(0, from); daysAgo < Math.min(to, BUSINESS.historyDays); daysAgo++) total += adSpend(source, daysAgo >= 30 && daysAgo < 60 ? 1 : 0) / 30
    spend[source] = Math.round(total)
  }
  return spend
}

/**
 * How a week's web sales are spread over its days, by days ago modulo 7 (mean 1). Keyed by days ago,
 * not by weekday, so the whole history is the same on every load and simply moves on a day each day.
 */
export const WEEK_SHAPE = [1.06, 0.97, 0.9, 0.93, 1.0, 1.1, 1.04] as const

/** The web revenue the shop aims to take `daysAgo` days ago, before any single order is drawn. */
export function webRevenueTarget(daysAgo: number): number {
  const window = daysAgo >= 30 && daysAgo < 60 ? BUSINESS.previousWindowShare : 1
  return (BUSINESS.webRevenue30d / 30) * window * WEEK_SHAPE[daysAgo % 7]!
}
