// Visits to the shop's own storefront: how many a day, on what, from where and by what route.
//
// The app holds no visit rows, so these are the business's figure (BUSINESS.visits30d) spread over
// the days the way sales are, and split in stated proportions that drift a little over time. One
// place, so the dashboards' sessions, conversion and traffic cards and the store's own report agree.
// (They used to be a fixed 1,340 sessions a day on one card, 37,600 on another and 88,400 on a third.)
//
// Everything is keyed by "days ago" (0 is today), like the orders.
//
// Pure, and imports by relative `.ts` path so node:test can load it (tests/business/).

import { BUSINESS, WEEK_SHAPE } from './profile.ts'
import { seeded } from './random.ts'
import type { Source } from './attribution.ts'

/** A day's weight against the others: the weekly rhythm, a little noise, and fewer visits in the earlier 30 days. */
function weight(daysAgo: number): number {
  const next = seeded(daysAgo * 6151 + 29)
  next()
  const earlier = daysAgo < 30 ? 1 : BUSINESS.previousWindowShare + 0.03
  return WEEK_SHAPE[daysAgo % 7]! * earlier * (0.96 + next() * 0.08)
}

const LAST_30 = Array.from({ length: 30 }, (_, daysAgo) => weight(daysAgo)).reduce((sum, w) => sum + w, 0)

/** Visits on the day `daysAgo` days ago. The last 30 days come to BUSINESS.visits30d, give or take rounding. */
export function visitsOn(daysAgo: number): number {
  return Math.round((BUSINESS.visits30d * weight(daysAgo)) / LAST_30)
}

/** Visits over the days `from` (inclusive) to `to` (exclusive) days ago. */
export function visitsBetween(from: number, to: number): number {
  let total = 0
  for (let daysAgo = from; daysAgo < to; daysAgo++) total += visitsOn(daysAgo)
  return total
}

export type TrafficSplit = 'device' | 'country' | 'source'

/**
 * Each split's parts: the share of visits today, and how that share is moving (a positive drift is a
 * part that is growing: 0.1 means its share was about 10% smaller 60 days ago).
 */
const SPLITS: Record<TrafficSplit, readonly (readonly [label: string, share: number, drift: number])[]> = {
  device: [['Mobile', 0.62, 0.05], ['Desktop', 0.29, -0.07], ['Tablet', 0.06, 0.02], ['Other', 0.03, 0.1]],
  country: [['United States', 0.72, 0.01], ['Canada', 0.14, 0.06], ['United Kingdom', 0.09, -0.04], ['France', 0.05, 0.08]],
  source: [
    ['Direct', 0.3, 0], ['Organic search', 0.27, 0.05], ['Email', 0.15, 0.08],
    ['Paid search', 0.14, -0.06], ['Social', 0.1, 0.1], ['Referral', 0.04, -0.03],
  ] satisfies readonly (readonly [Source, number, number])[],
}

/** Visits over `from`…`to` days ago by device, country or source, in the order the parts are listed. */
export function visitsBy(split: TrafficSplit, from: number, to: number): Array<{ label: string; visits: number }> {
  const parts = SPLITS[split]
  const totals = parts.map(() => 0)
  for (let daysAgo = from; daysAgo < to; daysAgo++) {
    const raw = parts.map(([, share, drift]) => share * (1 - (drift * daysAgo) / 60))
    const sum = raw.reduce((a, b) => a + b, 0)
    const visits = visitsOn(daysAgo)
    raw.forEach((value, i) => { totals[i]! += (visits * value) / sum })
  }
  return parts.map(([label], i) => ({ label, visits: Math.round(totals[i]!) }))
}

/** Of the shoppers who put something in a cart, this share go on to order. */
export const CART_TO_ORDER = 0.32
