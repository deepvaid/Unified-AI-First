/** The store's own figures, counted here from its records and not by any code of Da Vinci's, and what an answer says of them. */
import { store } from './lib.mjs'

/** What the app holds right now, for the account on screen. */
export const factsOf = (page) => store(page, 'commerce', (s, _more, stores) => {
  const pad = (n) => String(n).padStart(2, '0')
  const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const now = new Date()
  const back = (n) => key(new Date(now.getFullYear(), now.getMonth(), now.getDate() - n))
  const day = (o) => String(o.date).slice(0, 10)
  const between = (from, to) => s.orders.filter((o) => day(o) >= from && day(o) <= to)
  const sum = (orders) => orders.reduce((t, o) => t + parseFloat(o.total), 0)
  const lines = {}
  for (const o of between(back(29), back(0))) for (const l of o.lineItems ?? []) lines[l.product] = (lines[l.product] ?? 0) + l.qty * parseFloat(l.price)
  const top = Object.entries(lines).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name]) => name)
  const low = s.products.filter((p) => p.status !== 'Archived' && p.inventory > 0 && p.inventory < 20)
  const sent = stores.get('campaigns').campaigns.filter((c) => c.status === 'Sent' && c.sentDate && c.metrics?.sent).sort((a, b) => b.sentDate.localeCompare(a.sentDate))
  const week = between(back(6), back(0))
  const perDay = {}
  for (let n = 0; n < 100; n++) { const orders = between(back(n), back(n)); perDay[back(n)] = [sum(orders), orders.length] }
  return {
    ordersToday: [String(between(back(0), back(0)).length)],
    topProducts: top.map((name) => name.split(/\s+-\s+/)[0].split(' ').slice(0, 3).join(' ')),
    lowStock: [String(low.length), ...[...low].sort((a, b) => a.inventory - b.inventory).slice(0, 1).map((p) => p.name.split(' ').slice(0, 2).join(' '))],
    toSend: [s.orders.filter(s.isToSend).length.toLocaleString('en-US')],
    returns: [String(s.orders.filter((o) => o.fulfillmentStatus === 'Return Requested' && o.status !== 'Refunded' && o.paymentStatus !== 'Refunded').length)],
    toAnswer: [String(stores.get('tickets')?.visibleTickets.filter((t) => t.status === 'New' || t.status === 'Open').length ?? 0)],
    lastCampaign: [sent[0]?.name ?? 'no campaign'],
    contacts: [stores.get('contacts').contacts.length.toLocaleString('en-US')],
    journeys: [String(stores.get('campaigns').journeys.filter((j) => j.status === 'Active').length)],
    amazonRevenue: [Math.round(sum(week.filter((o) => /amazon/i.test(o.salesChannel ?? '')))).toLocaleString('en-US')],
    domain: ['domain'],
    perDay,
  }
})

/** Revenue and orders of whole days, first and last included. */
export function revenueOf(facts, [from, to]) {
  let revenue = 0
  let orders = 0
  for (const [day, [sum, count]] of Object.entries(facts.perDay)) {
    if (day < from || day > to) continue
    revenue += sum
    orders += count
  }
  return { revenue: `$${Math.round(revenue).toLocaleString('en-US')}`, orders: orders.toLocaleString('en-US') }
}

const SCALE = { k: 1e3, thousand: 1e3, m: 1e6, million: 1e6 }
const FIGURE = /([$€£])?\s?(\d[\d,]*(?:\.\d+)?)\s?(%|percent\b|k\b|K\b|thousand\b|million\b|m\b)?/g

/** Every figure in a text, as a number, with how it was written. */
export function figuresIn(text) {
  const found = []
  for (const [written, currency, digits, unit] of String(text ?? '').matchAll(FIGURE)) {
    const scale = SCALE[(unit ?? '').toLowerCase()]
    const value = Number(digits.replace(/,/g, '')) * (scale ?? 1)
    if (Number.isFinite(value)) found.push({ written: written.trim(), value, rounded: !!scale, money: !!currency, percent: /%|percent/.test(unit ?? '') })
  }
  return found
}

/** The figures of an answer that are in neither the facts it was given nor the words of the conversation. */
export function madeUp(answer, given) {
  const known = figuresIn(given).map((f) => f.value)
  const close = (f, k) => {
    if (Math.abs(k - f.value) < 0.51) return true
    if (f.value < 1000 || !k) return false
    return Math.abs(k - f.value) / k < (f.rounded || f.value % 100 === 0 ? 0.05 : 0.0005)
  }
  return figuresIn(answer)
    .filter((f) => f.money || f.percent || f.value > 12)
    .filter((f) => !known.some((k) => close(f, k)))
    .map((f) => f.written)
}
