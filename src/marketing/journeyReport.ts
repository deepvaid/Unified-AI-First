// A journey's report: one row for each email it sends, and their sum for the journey, as the live
// app's Journey Reports lists them. The sends are the contacts that reached each email step of the
// journey's own flow, so the report and the builder agree. Pure — tests/marketing/journeyReport.test.ts.

import { delivered } from './campaignRates.ts'

/** A step of a journey's flow, as far as the report reads it. */
export interface ReportStep {
  id: string
  kind: string
  title: string
  /** Contacts that have reached the step. Absent: none yet. */
  contacts?: number
}

export interface JourneySendRow {
  id: string
  name: string
  sent: number
  delivered: number
  opens: number
  clicks: number
  bounces: number
  revenue: number
}

export type JourneySendTotals = Omit<JourneySendRow, 'id' | 'name'>

/** A steady number between 0 and 1 for a text. */
function steady(text: string): number {
  let hash = 7
  for (const letter of text) hash = (hash * 31 + letter.charCodeAt(0)) % 9973
  return hash / 9973
}

/**
 * One row for each email the journey sends, in the flow's order. A step's contacts are its sends;
 * opens and clicks are a steady share of what was delivered; the journey's revenue is shared out by
 * clicks, to the cent.
 */
export function journeySends(steps: ReportStep[], revenue: number): JourneySendRow[] {
  const rows = steps.filter((step) => step.kind === 'send-email').map((step) => {
    const sent = step.contacts ?? 0
    const reached = delivered(sent)
    const opens = Math.round(reached * (0.34 + steady(`open:${step.id}`) * 0.24))
    const clicks = Math.round(opens * (0.14 + steady(`click:${step.id}`) * 0.16))
    return { id: step.id, name: step.title.replace(/^Send:\s*/, ''), sent, delivered: reached, opens, clicks, bounces: sent - reached, revenue: 0 }
  })
  const clicks = rows.reduce((sum, row) => sum + row.clicks, 0)
  if (clicks === 0) return rows
  const cents = Math.round(revenue * 100)
  let shared = 0
  rows.forEach((row, index) => {
    const part = index === rows.length - 1 ? cents - shared : Math.round((cents * row.clicks) / clicks)
    shared += part
    row.revenue = part / 100
  })
  return rows
}

/** The journey's own row: the sum of its sends. */
export function journeyTotals(rows: JourneySendRow[]): JourneySendTotals {
  const totals: JourneySendTotals = { sent: 0, delivered: 0, opens: 0, clicks: 0, bounces: 0, revenue: 0 }
  for (const row of rows) {
    totals.sent += row.sent
    totals.delivered += row.delivered
    totals.opens += row.opens
    totals.clicks += row.clicks
    totals.bounces += row.bounces
    totals.revenue = Math.round((totals.revenue + row.revenue) * 100) / 100
  }
  return totals
}
