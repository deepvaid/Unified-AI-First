// A single day on a dashboard, hour by hour: one rule, for the ready-made widgets and the built ones.
//
// Pure: no `@/` imports, so node:test can load it (tests/dashboards/).

import { splitWhole } from '../../utils/splitWhole.ts'

/**
 * Intraday shape for one-day windows (Today / Yesterday). The mock orders carry a
 * calendar date only, so a single day would plot as one point; instead the day's
 * total is spread across 24 hourly buckets on a retail curve — quiet overnight,
 * a late-morning peak, an evening peak — the way Shopify's hourly view reads.
 * Weights sum to 1, so every total is preserved exactly.
 */
const INTRADAY_WEIGHTS = [
  0.6, 0.4, 0.3, 0.25, 0.25, 0.35, 0.6, 1.1, 1.9, 2.8, 3.4, 3.7,
  3.6, 3.3, 3.1, 3.0, 3.2, 3.6, 4.1, 4.4, 4.0, 3.2, 2.1, 1.2,
].map((w, _, all) => w / all.reduce((sum, value) => sum + value, 0))

/** Spread a day total over 24 hours; integer totals stay integers (largest remainder). */
export function spreadAcrossHours(total: number): number[] {
  if (Number.isInteger(total)) return splitWhole(total, INTRADAY_WEIGHTS)
  return INTRADAY_WEIGHTS.map((w) => Math.round(total * w * 100) / 100)
}

/** "12am" … "11pm" — the hourly axis for a one-day window. */
export function hourLabel(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12
  return `${h12}${hour < 12 ? 'am' : 'pm'}`
}
