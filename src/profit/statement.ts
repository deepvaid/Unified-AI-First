// The Profit report: from what the business sold to what it kept, for the whole business or for one
// sales channel or store. Each line says where its figure comes from: counted from the account's own
// data, estimated, typed in by the merchant, or still needed.
//
// The sales come in as plain facts (src/stores/useProfit.ts makes them from the orders), so this is
// pure and node:test can load it (tests/profit/). Amounts on a statement are whole dollars, and the
// lines add up to the totals under them exactly.

import { PAID_SOURCES, BUSINESS } from '../business/profile.ts'
import type { PaidSource } from '../business/profile.ts'
import { accountingName, operatingTotal } from './inputs.ts'
import type { ProfitInputs } from './inputs.ts'
import { PAYMENT_RATES, marketplaceRate, paymentFee } from './rates.ts'
import type { PaymentKind } from './rates.ts'

// ── What a sale is, to this report ──────────────────────────────────────────

export interface SaleLine {
  /** The product's name. */
  label: string
  /** What the line sold for, after any markdown, less its share of money given back. */
  revenue: number
  /** What the goods that did not go back into stock sold for, when money was given back: what their cost is estimated from. */
  sold?: number
  /** What the shop paid for the goods on it, or null when the product has no cost price on file. */
  cost: number | null
}

/** The amount a line's cost share is taken of: the goods cost what they cost, however much was given back later. */
export const soldFor = (line: SaleLine): number => line.sold ?? line.revenue

export interface SaleFact {
  id: number
  /** The sales channel's name: "Online Store", "POS", "Amazon". */
  channel: string
  kind: 'web' | 'store' | 'marketplace'
  /** The store it was rung up in, for a sale at a register. */
  location: string | null
  /** The order's total as Sales Summary adds it up: tax in, and an in-store refund as a minus. */
  booked: number
  /** Paid for and kept: not cancelled, refunded or still unpaid. */
  counts: boolean
  /** Not kept, but paid for: cancelled or given back since. The gateway keeps its fee for taking the payment. */
  paymentTaken?: boolean
  /** Sales tax inside `booked`, less the tax given back with a partial refund. */
  tax: number
  /** What a partial refund gave back of a sale that was kept, tax out. */
  returned?: number
  lines: SaleLine[]
  /** A sale refunded in full whose goods left and did not go back into stock: nothing was kept, and what they cost stays spent. */
  lost?: SaleLine[]
  payment: PaymentKind
  /** A sale paid in more than one way: what each way paid. Absent: `payment` paid it all. */
  payments?: Array<{ kind: PaymentKind; amount: number }>
  /** A web or marketplace order with something to send that was paid for and has left the warehouse: it cost a label and a box, also when it was refunded since. */
  shipped: boolean
  /** The ad source that brought it, if one did. */
  paidSource: PaidSource | null
}

/** What a kept sale adds to net revenue: what was charged, less the tax passed on and what was given back. */
export const netOf = (fact: SaleFact): number => (fact.counts ? fact.booked - fact.tax - (fact.returned ?? 0) : 0)

// ── The statement ────────────────────────────────────────────────────────────

export type Provenance = 'data' | 'estimated' | 'entered' | 'needed'
export type LineKey = 'revenue' | 'cogs' | 'paymentFees' | 'marketplaceFees' | 'shipping' | 'marketing' | 'operating' | 'tax'

export interface StatementLine {
  key: LineKey
  label: string
  /** Whole dollars; a cost is a minus. Null while it cannot be worked out yet. */
  amount: number | null
  provenance: Provenance
  /** Where the figure comes from, in a few words. */
  source: string
  /** What the line's button does: show the working, improve an estimate, or give what is missing. */
  action: 'view' | 'refine' | 'add'
}

export interface StatementDetail {
  revenue: { booked: number; notKept: number; tax: number; net: number; orders: number; ordersNotKept: number }
  cogs: {
    /** Cost of the lines that have a cost price, and of those that do not (estimated). */
    known: number
    estimated: number
    /** The share of product revenue that has a cost price behind it, 0 to 1. */
    coverage: number
    /** The cost share of revenue used for the estimate, 0 to 1. */
    ratio: number
    /** The part of both that refunded sales leave behind: goods that did not go back into stock. */
    refunded: number
    /** Products sold without a cost price, biggest first. */
    missing: Array<{ label: string; revenue: number }>
  }
  paymentFees: Array<{ label: string; rate: string; payments: number; charged: number; fee: number }>
  marketplaceFees: Array<{ channel: string; rate: number; sales: number; fee: number }>
  shipping: { orders: number; perOrder: number; estimated: boolean }
  marketing: Array<{ source: PaidSource; spend: number; share: number }>
}

export interface Statement {
  lines: StatementLine[]
  revenue: number
  /** Revenue less the costs that come with each sale. */
  contribution: number
  /** Contribution profit as a share of revenue, 0 to 1. */
  margin: number
  /** Null for one channel or store (overheads are the whole business's), and while inputs are missing. */
  netIncome: number | null
  /** How many inputs net income still waits for. */
  missing: number
  progress: { total: number; confirmed: number; estimated: number; needed: number }
  detail: StatementDetail
}

export interface StatementOptions {
  /** Full calendar months plus the fraction of the current month incurred so far. */
  operatingMonths?: number
  /** The whole business: overheads and tax apply, and all ad spend is its own. */
  whole: boolean
  /** What the period's ads cost, by source (adSpendBetween in src/business/profile.ts). Null with no ad account connected: there is no Marketing line. */
  adSpend: Record<PaidSource, number> | null
}

/** The cost share assumed where nothing sold in a period has a cost price at all. */
export const FALLBACK_COST_SHARE = 0.6

const dollars = (amount: number): number => Math.round(amount) || 0
const minus = (amount: number): number => 0 - dollars(amount) || 0
const sum = <T>(items: readonly T[], of: (item: T) => number): number => items.reduce((total, item) => total + of(item), 0)

export type Book = 'online' | 'store'
export const bookOf = (fact: SaleFact): Book => (fact.kind === 'store' ? 'store' : 'online')

/**
 * The cost share of revenue on the lines that do have a cost price, for the web catalogue and for the
 * stores' range. Taken over every sale of the period, not the scope's own, so an estimate is made the
 * same way for a channel as for the business and the channels add up to the whole.
 */
export function costShares(all: readonly SaleFact[]): Record<Book, number> {
  const tally: Record<Book, { cost: number; revenue: number }> = { online: { cost: 0, revenue: 0 }, store: { cost: 0, revenue: 0 } }
  for (const fact of all) {
    if (!fact.counts) continue
    for (const line of fact.lines) {
      if (line.cost === null) continue
      tally[bookOf(fact)].cost += line.cost
      tally[bookOf(fact)].revenue += soldFor(line)
    }
  }
  const share = (book: Book): number => (tally[book].revenue > 0 ? tally[book].cost / tally[book].revenue : FALLBACK_COST_SHARE)
  return { online: share('online'), store: share('store') }
}

const PAYMENT_GROUPS: Array<{ kind: PaymentKind; label: string; rate: string }> = [
  { kind: 'card', label: 'Cards and wallets', rate: PAYMENT_RATES.card.label },
  { kind: 'paypal', label: 'PayPal', rate: PAYMENT_RATES.paypal.label },
  { kind: 'klarna', label: 'Klarna', rate: PAYMENT_RATES.klarna.label },
  { kind: 'afterpay', label: 'Afterpay', rate: PAYMENT_RATES.afterpay.label },
  { kind: 'affirm', label: 'Affirm', rate: PAYMENT_RATES.affirm.label },
  { kind: 'zip', label: 'Zip', rate: PAYMENT_RATES.zip.label },
  { kind: 'none', label: 'Cash, gift cards and transfers', rate: 'No fee' },
]

/**
 * The statement for `scope`, a set of the period's sales. `all` is every sale of the period: ad spend is
 * shared out by a scope's part of the revenue ads brought, and estimates use the whole period's figures.
 */
export function buildStatement(scope: readonly SaleFact[], all: readonly SaleFact[], inputs: ProfitInputs, options: StatementOptions): Statement {
  const kept = scope.filter((fact) => fact.counts)
  const hasOnline = options.whole || scope.some((fact) => fact.kind !== 'store')

  // Net revenue, and how it differs from the sales Sales Summary shows.
  const booked = sum(scope, (fact) => fact.booked)
  const tax = sum(kept, (fact) => fact.tax)
  const net = sum(kept, netOf)
  const revenue = dollars(net)

  // Cost of goods: cost prices where there are any, the period's average cost share where not.
  const shares = costShares(all)
  let known = 0
  let knownRevenue = 0
  let estimated = 0
  let productRevenue = 0
  const missingByLabel = new Map<string, number>()
  for (const fact of kept) {
    for (const line of fact.lines) {
      productRevenue += line.revenue
      if (line.cost === null) {
        estimated += soldFor(line) * shares[bookOf(fact)]
        missingByLabel.set(line.label, (missingByLabel.get(line.label) ?? 0) + line.revenue)
      } else {
        known += line.cost
        knownRevenue += line.revenue
      }
    }
  }
  let refunded = 0
  for (const fact of scope) {
    for (const line of fact.lost ?? []) {
      const cost = line.cost ?? soldFor(line) * shares[bookOf(fact)]
      if (line.cost === null) estimated += cost
      else known += cost
      refunded += cost
    }
  }
  const coverage = productRevenue > 0 ? knownRevenue / productRevenue : 1
  const allCosted = estimated === 0

  // Payment fees, by how the sale was paid. A marketplace takes its own payment: see its selling fee.
  // A fee is not given back with a refund, so every payment taken counts; a register's refunded sale is booked as a minus.
  const taken = scope.filter((fact) => fact.counts || fact.paymentTaken)
    .flatMap((fact) => fact.payments ?? [{ kind: fact.payment, amount: fact.booked }])
    .map((payment) => ({ ...payment, amount: Math.abs(payment.amount) }))
  const paymentFees = PAYMENT_GROUPS.map((group) => {
    const paid = taken.filter((payment) => payment.kind === group.kind)
    return { label: group.label, rate: group.rate, payments: paid.length, charged: sum(paid, (payment) => payment.amount), fee: sum(paid, (payment) => paymentFee(payment.kind, payment.amount)) }
  }).filter((group) => group.payments > 0)

  // Marketplace selling fees, on what each marketplace sold.
  const marketplaces = [...new Set(kept.filter((fact) => fact.kind === 'marketplace').map((fact) => fact.channel))]
  const marketplaceFees = marketplaces.map((channel) => {
    const sales = sum(kept.filter((fact) => fact.channel === channel), netOf)
    return { channel, rate: marketplaceRate(channel), sales, fee: sales * marketplaceRate(channel) }
  }).sort((a, b) => b.fee - a.fee)

  // Shipping and packaging: a cost per order sent.
  const sent = scope.filter((fact) => fact.shipped && fact.kind !== 'store').length
  const perOrder = inputs.shippingCostPerOrder ?? BUSINESS.shippingCostPerOrder

  // Marketing: each ad source's spend, by the scope's part of the revenue that source brought.
  const broughtBy = (facts: readonly SaleFact[], source: PaidSource): number => sum(facts.filter((fact) => fact.counts && fact.paidSource === source), netOf)
  const { adSpend } = options
  const marketing = adSpend === null ? [] : PAID_SOURCES.map((source) => {
    const everywhere = broughtBy(all, source)
    const share = options.whole ? 1 : everywhere > 0 ? broughtBy(scope, source) / everywhere : 0
    return { source, share, spend: adSpend[source] * share }
  })

  const lines: StatementLine[] = [
    { key: 'revenue', label: 'Net revenue', amount: revenue, provenance: 'data', source: 'Maropost orders', action: 'view' },
    {
      key: 'cogs',
      label: 'Cost of goods',
      amount: minus(known + estimated),
      provenance: allCosted ? 'data' : 'estimated',
      source: allCosted ? 'Cost prices' : !missingByLabel.size ? 'Partly estimated' : `${Math.round(coverage * 100)}% from cost prices`,
      action: allCosted ? 'view' : 'refine',
    },
    { key: 'paymentFees', label: 'Payment fees', amount: minus(sum(paymentFees, (group) => group.fee)), provenance: 'data', source: 'Payment gateway', action: 'view' },
  ]
  if (marketplaceFees.length) {
    lines.push({ key: 'marketplaceFees', label: 'Marketplace fees', amount: minus(sum(marketplaceFees, (row) => row.fee)), provenance: 'data', source: 'Marketplace reports', action: 'view' })
  }
  if (hasOnline) {
    const entered = inputs.shippingCostPerOrder !== null
    lines.push({ key: 'shipping', label: 'Shipping and packaging', amount: minus(sent * perOrder), provenance: entered ? 'entered' : 'estimated', source: entered ? 'Your cost per order' : 'Per-order estimate', action: 'refine' })
    if (adSpend) lines.push({ key: 'marketing', label: 'Marketing', amount: minus(sum(marketing, (row) => row.spend)), provenance: 'data', source: 'Ads connected', action: 'view' })
  }
  const contribution = sum(lines, (line) => line.amount ?? 0)

  // Overheads and tax belong to the business, not to one channel or store.
  let netIncome: number | null = null
  let missing = 0
  if (options.whole) {
    const from = inputs.accounting ? `From ${accountingName(inputs.accounting)}` : null
    const operating = inputs.operating ? minus(operatingTotal(inputs.operating) * (options.operatingMonths ?? 1)) : null
    const rate = inputs.taxRatePct
    const taxOnProfit = operating === null || rate === null ? null : minus(Math.max(0, contribution + operating) * (rate / 100))
    missing = (operating === null ? 1 : 0) + (rate === null ? 1 : 0)
    lines.push(
      { key: 'operating', label: 'Operating costs', amount: operating, provenance: operating === null ? 'needed' : from ? 'data' : 'entered', source: operating === null ? 'Needed' : from ?? 'Entered by you', action: operating === null ? 'add' : 'refine' },
      { key: 'tax', label: 'Tax', amount: taxOnProfit, provenance: rate === null ? 'needed' : from ? 'data' : 'entered', source: rate === null ? 'Needed' : `${rate}% of profit${from ? ` · ${from}` : ''}`, action: rate === null ? 'add' : 'refine' },
    )
    if (operating !== null && taxOnProfit !== null) netIncome = contribution + operating + taxOnProfit
  }

  const count = (provenance: Provenance): number => lines.filter((line) => line.provenance === provenance).length
  return {
    lines,
    revenue,
    contribution,
    margin: revenue > 0 ? contribution / revenue : 0,
    netIncome,
    missing,
    progress: { total: lines.length, confirmed: count('data') + count('entered'), estimated: count('estimated'), needed: count('needed') },
    detail: {
      revenue: { booked, notKept: booked - tax - net, tax, net, orders: kept.length, ordersNotKept: scope.length - kept.length },
      cogs: {
        known,
        estimated,
        coverage,
        ratio: shares.online,
        refunded,
        missing: [...missingByLabel].map(([label, soldFor]) => ({ label, revenue: soldFor })).sort((a, b) => b.revenue - a.revenue),
      },
      paymentFees,
      marketplaceFees,
      shipping: { orders: sent, perOrder, estimated: inputs.shippingCostPerOrder === null },
      marketing,
    },
  }
}

// ── By sales channel, by store ───────────────────────────────────────────────

export type SplitBy = 'channel' | 'location'

/** Where an order with no store behind it is filed when the business is split by location. */
export const ONLINE_LOCATION = 'Online orders'

export interface SaleGroup {
  label: string
  facts: SaleFact[]
}

/** The period's sales by sales channel or by store, the one with the most kept revenue first. */
export function splitSales(facts: readonly SaleFact[], by: SplitBy): SaleGroup[] {
  const groups = new Map<string, SaleFact[]>()
  for (const fact of facts) {
    const label = by === 'channel' ? fact.channel : fact.location ?? ONLINE_LOCATION
    const group = groups.get(label)
    if (group) group.push(fact)
    else groups.set(label, [fact])
  }
  return [...groups]
    .map(([label, group]) => ({ label, facts: group }))
    .sort((a, b) => sum(b.facts, netOf) - sum(a.facts, netOf) || a.label.localeCompare(b.label))
}

/** One line's amount on a statement; 0 where the statement has no such line. */
export function amountOf(statement: Statement, key: LineKey): number {
  return statement.lines.find((line) => line.key === key)?.amount ?? 0
}

/** An amount as a share of the statement's net revenue: 1 for revenue itself, a minus for a cost. Null while either is unknown. */
export function shareOf(statement: Statement, amount: number | null): number | null {
  return amount === null || statement.revenue <= 0 ? null : amount / statement.revenue
}
