// How a campaign report splits its headline figures (by mailbox provider, link and hour). Every split
// adds up to the figure it splits.
//
// Pure: node:test loads it (tests/marketing/campaignShares.test.ts).

import { delivered, type SendMetrics } from './campaignRates.ts'

/** `total` shared out in whole numbers by weight, no part above its limit. */
export function shareOut(total: number, weights: number[], limits?: number[]): number[] {
  const limit = (i: number) => limits?.[i] ?? total
  const exact = weights.map(() => 0)
  // A part that reaches its limit stays there, and the others take what it could not.
  let open = weights.map((_, i) => i)
  let left = total
  while (open.length && left > 0) {
    const weight = open.reduce((sum, i) => sum + weights[i]!, 0)
    if (weight <= 0) break
    const full = open.filter((i) => (left * weights[i]!) / weight >= limit(i))
    if (!full.length) {
      for (const i of open) exact[i] = (left * weights[i]!) / weight
      break
    }
    for (const i of full) {
      exact[i] = limit(i)
      left -= limit(i)
    }
    open = open.filter((i) => !full.includes(i))
  }
  // Whole numbers: the largest fractions take what rounding down left over.
  const parts = exact.map(Math.floor)
  let rest = Math.min(total, Math.round(exact.reduce((sum, n) => sum + n, 0))) - parts.reduce((sum, n) => sum + n, 0)
  const byFraction = exact.map((n, i) => ({ i, fraction: n - Math.floor(n) })).sort((a, b) => b.fraction - a.fraction)
  for (const { i } of byFraction) {
    if (rest <= 0) break
    if (parts[i]! < limit(i)) {
      parts[i]! += 1
      rest -= 1
    }
  }
  return parts
}

/** Who the mail went to: each provider's share of the audience, and how readily its readers open. */
const PROVIDERS = [
  { isp: 'Gmail', share: 0.44, opens: 0.41 },
  { isp: 'Outlook / Hotmail', share: 0.23, opens: 0.33 },
  { isp: 'Apple Mail', share: 0.16, opens: 0.48 },
  { isp: 'Yahoo', share: 0.11, opens: 0.29 },
  { isp: 'Other', share: 0.06, opens: 0.24 },
]

const percent = (part: number, whole: number): number => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0)

/** The campaign's delivered and opened mail by mailbox provider. */
export function providerRows(metrics: SendMetrics) {
  const total = delivered(metrics.sent)
  const reached = shareOut(total, PROVIDERS.map((p) => p.share))
  // Past half, the unopened mail is what is shared out: a very well opened campaign would fill some
  // providers to 100% otherwise.
  const opened = metrics.opens * 2 <= total
    ? shareOut(metrics.opens, PROVIDERS.map((p, i) => reached[i]! * p.opens), reached)
    : shareOut(total - metrics.opens, PROVIDERS.map((p, i) => reached[i]! * (1 - p.opens)), reached).map((unopened, i) => reached[i]! - unopened)
  return PROVIDERS.map(({ isp }, i) => ({
    isp,
    delivered: reached[i]!,
    deliveredShare: percent(reached[i]!, total),
    opened: opened[i]!,
    openRate: percent(opened[i]!, reached[i]!),
  }))
}
