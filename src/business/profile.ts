// The demo business, stated once: Scooter Village, a scooter and e-bike shop.
//
// Every page used to state its own size of business: $24,530 a month on the dashboard, $937,151 of
// email revenue, $1.25M on Sales Summary, 62 contacts beside a 45,231-subscriber list. The sample
// data is now generated from these figures (src/business/orders.ts, contacts.ts), and anything that
// cannot be counted from a row reads them from here.
//
// Pure: no imports, so node:test can load it (tests/business/).

export const BUSINESS = {
  name: 'Scooter Village',
  /** Days of order history the app holds: the last 30 days and the 30 before, for comparisons. */
  historyDays: 60,
  /** Web revenue over the last 30 days, in dollars. In-store sales add about 15% of the total on top. */
  webRevenue30d: 408_000,
  /** In-store revenue over the last 30 days, in dollars. */
  storeRevenue30d: 72_000,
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
} as const

/** Total revenue over the last 30 days: web and in-store. */
export const REVENUE_30D = BUSINESS.webRevenue30d + BUSINESS.storeRevenue30d

/**
 * How a week's web sales are spread over its days, by days ago modulo 7 (mean 1). Keyed by days ago,
 * not by weekday, so the whole history is the same on every load and simply moves on a day each day.
 */
export const WEEK_SHAPE = [1.06, 0.97, 0.9, 0.93, 1.0, 1.1, 1.04] as const

/** The web revenue the shop aims to take `daysAgo` days ago, before any single order is drawn. */
export function webRevenueTarget(daysAgo: number): number {
  const window = daysAgo < 30 ? 1 : BUSINESS.previousWindowShare
  return (BUSINESS.webRevenue30d / 30) * window * WEEK_SHAPE[daysAgo % 7]!
}
