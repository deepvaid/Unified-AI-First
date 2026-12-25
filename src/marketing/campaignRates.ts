// One definition of a campaign's rates, used by every page that states one: the campaigns list, a
// campaign's report, the Marketing landing page, the dashboards and what Da Vinci is told.
// They used to be worked out in five places, three ways: the same campaign read 91% open on the list
// and 93.2% on its report, and "click rate" meant clicks ÷ opens on the list, ÷ delivered on the
// report and ÷ sent to Da Vinci.
//
// Pure: no imports, so node:test can load it (tests/marketing/).

export interface SendMetrics {
  sent: number
  opens: number
  clicks: number
}

/** The share of a send that reaches an inbox. The sample data records sends, not bounces. */
export const DELIVERY_RATE = 0.986

/** Messages that reached an inbox. */
export const delivered = (sent: number): number => Math.round(sent * DELIVERY_RATE)

/** A percentage to one decimal place, 0 when there is nothing to divide by. */
const share = (part: number, whole: number): number => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0)

/** Delivered ÷ sent, for a report that shows both counts. */
export const deliveryRate = (sent: number): number => share(delivered(sent), sent)

/** Opens ÷ delivered. */
export const openRate = (metrics: SendMetrics): number => share(metrics.opens, delivered(metrics.sent))

/** Clicks ÷ delivered. */
export const clickRate = (metrics: SendMetrics): number => share(metrics.clicks, delivered(metrics.sent))

/** Clicks ÷ opens ("CTOR"): of the people who opened, how many clicked. */
export const clickToOpenRate = (metrics: SendMetrics): number => share(metrics.clicks, metrics.opens)

/** A text's rates. Its carriers report what was delivered, so that count is used as it is: delivered ÷ sent, and clicks ÷ delivered. */
export const smsRates = ({ sent, delivered: reached, clicks }: { sent: number; delivered: number; clicks: number }) =>
  ({ delivery: share(reached, sent), click: share(clicks, reached) })

/** The plain average of a rate across sends, to one decimal place; 0 for no sends. */
export function averageRate(sends: SendMetrics[], rate: (metrics: SendMetrics) => number): number {
  if (!sends.length) return 0
  return Math.round((sends.reduce((total, metrics) => total + rate(metrics), 0) / sends.length) * 10) / 10
}

/** "93.2%". */
export const formatRate = (value: number): string => `${value.toFixed(1)}%`
