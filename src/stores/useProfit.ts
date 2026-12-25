import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { CATALOGUE, isSent } from '@/business/catalogue'
import { amountRefunded, hasLeft, refundedByHand } from '@/commerce/orderRules'
import { taxIn } from '@/commerce/registerSales'
import { BUSINESS, PAID_SOURCES, adSpendBetween, type PaidSource } from '@/business/profile'
import { STORE_PRODUCTS } from '@/business/storeSales'
import {
  clearOperating,
  emptyInputs,
  readInputs,
  startingInputs,
  withSample,
  writeInputs,
  type AccountingProvider,
  type OperatingCosts,
  type ProfitInputs,
} from '@/profit/inputs'
import { DEFAULT_GOALS, NO_GOALS, goalWindow, progressFor, readGoalPeriod, readGoals, validGoals, type GoalPeriod, type GoalTargets } from '@/profit/goals'
import { buildOwnerView, type AdSpendFor, type OwnerPeriod, type OwnerSale, type OwnerView, type StockRow } from '@/profit/ownerView'
import { paymentKindOf } from '@/profit/rates'
import { buildStatement, splitSales, type SplitBy, type Statement } from '@/profit/statement'
import { useAccountsStore } from '@/stores/useAccounts'
import { daysAgoOf, useAnalyticsStore } from '@/stores/useAnalytics'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { TENDER_LABELS, skuAt, useCommerceStore, type Order } from '@/stores/useCommerce'
import { browserStorage } from '@/stores/demoKeep'
import { useRetailStore } from '@/stores/useRetail'

/** The two 30-day windows the account's orders cover in full: 0 is the last 30 days, 1 the 30 before. */
export type ProfitWindow = 0 | 1
export const WINDOW_DAYS = 30

/** What a SKU's product costs the shop, where that is known, its category, and whether it is sent at all. */
interface SkuFact {
  cost?: number
  category: string
  sent: boolean
}

export interface ProfitGroup {
  label: string
  statement: Statement
}

// The Profit report (Analytics › Profit). The rules are pure, in src/profit/; this store turns the
// account's orders into the sale facts they work on, and keeps what the merchant has told the report
// (running costs, tax rate, a shipping cost of their own) per account in the browser.
export const useProfitStore = defineStore('profit', () => {
  const accounts = useAccountsStore()
  const commerce = useCommerceStore()
  // The account on screen: the demo company's orders, or its own when someone signed up for it. An account
  // of someone's own starts with no costs, tax rate or goals given, and has no ad account connected.
  const { own: isOwn, orders, products } = useAccountRecords(() => accounts.activeId)
  const adSpend: AdSpendFor = (from, to) => (isOwn.value ? null : adSpendBetween(from, to))
  const analytics = useAnalyticsStore()
  const retail = useRetailStore()

  // ── Cost prices ────────────────────────────────────────────────────────────
  /** The shop's own catalogue as it is now. A product is known by its id, 1000 + its place in CATALOGUE, wherever it stands in the list. */
  const catalogue = computed(() => (isOwn.value ? products.value : commerce.products.filter((product) => CATALOGUE[product.id - 1000])))

  /** Each catalogue product's cost and category, and whether it is sent at all, by the SKU its past orders were sold under, even once it is deleted, and by the one it has now. */
  const catalogueBySku = computed(() => {
    if (isOwn.value) return ownBySku()
    const facts = new Map<string, SkuFact>(CATALOGUE.map((item, index) => [skuAt(index), { ...item, sent: isSent(item) }]))
    for (const { id, sku, category } of catalogue.value) {
      const fact = { cost: CATALOGUE[id - 1000]!.cost, category, sent: isSent(CATALOGUE[id - 1000]!) }
      facts.set(skuAt(id - 1000), fact).set(sku, fact)
    }
    return facts
  })

  /** The same for an account's own products, whose cost prices are on their variants. */
  function ownBySku(): Map<string, SkuFact> {
    const facts = new Map<string, SkuFact>()
    for (const { sku, category, productType, detail } of products.value) {
      const variants = detail?.variantsList ?? []
      const factOf = (costPrice?: string): SkuFact => ({ cost: Number(costPrice) || undefined, category, sent: productType !== 'Digital' && productType !== 'Service' })
      facts.set(sku, factOf(variants[0]?.costPrice))
      for (const variant of variants) if (variant.sku) facts.set(variant.sku, factOf(variant.costPrice))
    }
    return facts
  }

  const typeById = computed(() => new Map(commerce.products.map((product) => [product.id, product.productType])))
  /** Whether a line goes in a box: by its product's type, so also for a variant or a copy; by the catalogue once the product is deleted, and for an older order, which knows its SKU alone. */
  function isBoxed(line: Order['lineItems'][number]): boolean {
    if (line.productId !== undefined) {
      const type = typeById.value.get(line.productId)
      if (type) return type !== 'Digital' && type !== 'Service'
      const seeded = CATALOGUE[line.productId - 1000]
      if (seeded) return isSent(seeded)
    }
    return catalogueBySku.value.get(line.sku)?.sent !== false
  }

  // What the shop pays for a product, by SKU: the web catalogue (src/business/catalogue.ts, where
  // seven products have none) and the stores' range (src/business/storeSales.ts).
  const costBySku = computed(() => {
    const costs = new Map<string, number>()
    for (const [sku, { cost }] of catalogueBySku.value) if (cost !== undefined) costs.set(sku, cost)
    if (!isOwn.value) for (const product of STORE_PRODUCTS) costs.set(product.sku, product.cost)
    return costs
  })

  // ── Orders as sale facts ───────────────────────────────────────────────────
  const isPaidSource = (source: string | undefined): source is PaidSource => PAID_SOURCES.includes(source as PaidSource)

  /** `buyer`: what is only known from looking through every order, for the figures that need it. */
  function toFact(order: Order, daysAgo: number, buyer: Pick<OwnerSale, 'paidSource' | 'returning'> = { paidSource: null, returning: false }): OwnerSale {
    const kind = order.channelType === 'offline_store' ? 'store' : order.channelType === 'marketplace' ? 'marketplace' : 'web'
    const booked = parseFloat(order.total)
    // Paid for and kept. A cancelled, refunded or parked sale is on Sales Summary but is not revenue, and a
    // cancelled one says Paid until its money is given back.
    const counts = order.status !== 'Cancelled' && (order.paymentStatus === 'Paid' || order.paymentStatus === 'Partially Refunded')
    // A register sale says its own tax; a web order's total is goods plus shipping.
    const totals = order.pos?.totals
    const charged = !counts ? 0 : totals ? taxIn(totals) : Math.max(0, Math.round((booked - parseFloat(order.subtotal) - parseFloat(order.shipping)) * 100) / 100)
    // Where the shelf price has the tax in it, a line's price does too.
    const untaxed = totals?.taxMode === 'inclusive' && totals.total ? 1 - taxIn(totals) / (totals.total + (totals.surcharge ?? 0)) : 1
    // A partial refund gives back its share of the goods and of the tax. What the goods cost stays spent,
    // except for units that went back into stock.
    const share = counts && booked > 0 ? amountRefunded(order) / booked : 0
    const linesOf = (kept: number) => order.lineItems.map((line, i) => {
      // A demo store's own product is not in the shop's catalogue; one of the shop's sold in a web store is.
      const own = line.productId === undefined || catalogueBySku.value.has(line.sku)
      const back = (order.refunds ?? []).reduce((units, refund) => units + (refund.restocked ? refund.units?.[i] ?? 0 : 0), 0)
      const gone = Math.max(0, line.qty - back)
      const sold = line.qty * parseFloat(line.price) * (1 - line.discountPct / 100) * untaxed
      const unitCost = own ? costBySku.value.get(line.sku) : undefined
      return {
        label: line.product,
        revenue: sold * kept,
        ...(kept < 1 || back ? { sold: line.qty ? sold * gone / line.qty : 0 } : {}),
        cost: unitCost === undefined ? null : unitCost * gone,
        category: (own && catalogueBySku.value.get(line.sku)?.category) || null,
        sku: line.sku,
        qty: line.qty,
      }
    })
    // Refunded in full after the goods left: the money went back, the goods only if they are in stock again. What sending them cost stays spent.
    const refundedInFull = order.paymentStatus === 'Refunded'
    const left = (counts || refundedInFull) && (kind === 'store' || order.fulfillmentStatus === 'Return Requested' || hasLeft(commerce.shownFulfillmentOf(order).status))
    const lost = refundedInFull && left ? linesOf(0).filter((line) => line.cost || line.sold) : []
    const tax = charged * (1 - share)
    return {
      id: order.id,
      channel: order.salesChannel,
      kind,
      location: order.pos ? retail.locationName(order.pos.locationId) : null,
      booked,
      counts,
      ...(!counts && ['Paid', 'Partially Refunded', 'Refunded'].includes(order.paymentStatus) ? { paymentTaken: true } : {}),
      tax,
      ...(share ? { returned: (booked - charged) * share } : {}),
      lines: counts ? linesOf(1 - share) : [],
      ...(lost.length ? { lost } : {}),
      // A bank transfer, a paid invoice or a draft marked as paid never went through a gateway.
      payment: kind === 'marketplace' ? 'marketplace' : refundedByHand(order) ? 'none' : paymentKindOf(order.paymentMethod),
      // A split sale: each part under its own way of paying.
      ...(order.tenders && order.tenders.length > 1 ? { payments: order.tenders.map((t) => ({ kind: paymentKindOf(TENDER_LABELS[t.type]), amount: t.amount })) } : {}),
      // An order of gift cards or services alone has nothing to send.
      shipped: kind !== 'store' && left && (!order.lineItems.length || order.lineItems.some(isBoxed)),
      ...buyer,
      daysAgo,
      refunded: order.paymentStatus === 'Refunded' || order.paymentStatus === 'Partially Refunded',
      awaitingDispatch: counts && commerce.isToSend(order),
    }
  }

  /** Every sale the account's orders hold, each with how many days ago it was. */
  const sales = computed<OwnerSale[]>(() => {
    const held: OwnerSale[] = []
    for (const order of orders.value) {
      const daysAgo = daysAgoOf(order.date)
      if (daysAgo < 0 || daysAgo >= BUSINESS.historyDays) continue
      const source = analytics.orderSources.get(order.id)
      held.push(toFact(order, daysAgo, { paidSource: isPaidSource(source) ? source : null, returning: analytics.returningOrderIds.has(order.id) }))
    }
    return held
  })

  /** The sales of each window: today and the 29 days before, and the 30 days before those. */
  const facts = computed<[OwnerSale[], OwnerSale[]]>(() => [
    sales.value.filter((sale) => sale.daysAgo < WINDOW_DAYS),
    sales.value.filter((sale) => sale.daysAgo >= WINDOW_DAYS && sale.daysAgo < WINDOW_DAYS * 2),
  ])

  // ── What the merchant has told the report ──────────────────────────────────
  const inputsOf = (accountId: string) => readInputs(browserStorage(), accountId, isOwn.value ? emptyInputs : startingInputs)
  const inputs = ref<ProfitInputs>(inputsOf(accounts.activeId))
  watch(() => accounts.activeId, (accountId) => {
    inputs.value = inputsOf(accountId)
  })

  function keep(next: ProfitInputs) {
    inputs.value = next
    writeInputs(browserStorage(), accounts.activeId, next)
  }

  /** "Save, repeats every month": typed in, so no longer from accounting software. */
  function saveOperating(operating: OperatingCosts) {
    keep({ ...inputs.value, operating: { ...operating }, accounting: null })
  }

  function setTaxRate(taxRatePct: number | null) {
    keep({ ...inputs.value, taxRatePct, accounting: null })
  }

  /** The merchant's own cost of sending an order, or null to go back to the estimate. */
  function setShippingCost(shippingCostPerOrder: number | null) {
    keep({ ...inputs.value, shippingCostPerOrder })
  }

  /** "Fill sample figures": running costs and a tax rate, as if typed in. */
  function fillSample() {
    keep(withSample(inputs.value))
  }

  /** A connected accounting package brings the running costs and the tax rate. Simulated: no data leaves the browser. */
  function connectAccounting(provider: AccountingProvider) {
    keep(withSample(inputs.value, provider))
  }

  /** The figures it brought stay, as the merchant's own. */
  function disconnectAccounting() {
    keep({ ...inputs.value, accounting: null })
  }

  /** "Clear" under Monthly operating costs. */
  function clearCosts() {
    keep(clearOperating(inputs.value))
  }

  const today = new Date()
  const goalKey = computed(() => `mp_goals_v1:${accounts.activeId}:${today.getFullYear()}`)
  const goalsOf = (key: string) => readGoals(browserStorage(), key, isOwn.value ? NO_GOALS : DEFAULT_GOALS)
  const targets = ref(goalsOf(goalKey.value))
  const hasGoals = computed(() => validGoals(targets.value))
  const goalPeriodKey = () => `mp_goal_period_v1:${accounts.activeId}`
  const goalPeriod = ref<GoalPeriod>(readGoalPeriod(browserStorage(), goalPeriodKey()))
  /** The period last chosen on the goals: the dashboard shows them for its own dates, which is not a choice. */
  const chosenPeriods = new Map<string, GoalPeriod>()
  function showKeptGoalPeriod() {
    goalPeriod.value = chosenPeriods.get(goalPeriodKey()) ?? readGoalPeriod(browserStorage(), goalPeriodKey())
  }
  function chooseGoalPeriod(period: GoalPeriod) {
    goalPeriod.value = period
    chosenPeriods.set(goalPeriodKey(), period)
    try {
      browserStorage()?.setItem(goalPeriodKey(), period)
    } catch { /* Kept for this session only. */ }
  }
  watch(goalKey, key => {
    targets.value = goalsOf(key)
    showKeptGoalPeriod()
  }, { flush: 'sync' })

  function saveGoals(next: GoalTargets) {
    if (!validGoals(next)) return false
    targets.value = { ...next }
    try {
      const storage = browserStorage()
      if (!storage) return false
      storage.setItem(goalKey.value, JSON.stringify(next))
      return true
    } catch { return false }
  }

  /** The part of a period the business has been running for: an account of someone's own starts paying its costs with its first sale. */
  function runningShare(from: number, to: number): number {
    if (!isOwn.value) return 1
    const firstSale = Math.max(-1, ...sales.value.map((sale) => sale.daysAgo))
    return Math.max(0, Math.min(1, (firstSale + 1 - from) / (to - from)))
  }

  function totalsFor(from: number, to: number, operatingMonths = (to - from) / WINDOW_DAYS) {
    const rows = sales.value.filter(sale => sale.daysAgo >= from && sale.daysAgo < to)
    return buildStatement(rows, rows, inputs.value, { whole: true, operatingMonths: operatingMonths * runningShare(from, to), adSpend: adSpend(from, to) })
  }

  const calendar = computed(() => goalWindow(today, goalPeriod.value))
  const goalStatement = computed(() => totalsFor(0, calendar.value.elapsed, calendar.value.operatingMonths))
  const progress = computed(() => ({
    revenue: progressFor(goalStatement.value.revenue, targets.value.revenue, calendar.value),
    contribution: progressFor(goalStatement.value.contribution, targets.value.contribution, calendar.value),
  }))

  // ── Statements ─────────────────────────────────────────────────────────────
  const wholeStatements = computed<[Statement, Statement]>(() => [
    buildStatement(facts.value[0], facts.value[0], inputs.value, { whole: true, operatingMonths: runningShare(0, WINDOW_DAYS), adSpend: adSpend(0, WINDOW_DAYS) }),
    buildStatement(facts.value[1], facts.value[1], inputs.value, { whole: true, operatingMonths: runningShare(WINDOW_DAYS, WINDOW_DAYS * 2), adSpend: adSpend(WINDOW_DAYS, WINDOW_DAYS * 2) }),
  ])

  function splitPeriod(rows: OwnerSale[], from: number, to: number, by: SplitBy): ProfitGroup[] {
    const spend = adSpend(from, to)
    return splitSales(rows, by).map(group => ({
      label: group.label,
      statement: buildStatement(group.facts, rows, inputs.value, { whole: false, adSpend: spend }),
    }))
  }

  const goalRows = computed(() => sales.value.filter(sale => sale.daysAgo < calendar.value.elapsed))
  const goalChannels = computed(() => splitPeriod(goalRows.value, 0, calendar.value.elapsed, 'channel'))
  const goalLocations = computed(() => splitPeriod(goalRows.value, 0, calendar.value.elapsed, 'location'))
  const splitStatements = computed(() => {
    const split = (by: SplitBy) => facts.value.map((rows, i) => splitPeriod(rows, i * WINDOW_DAYS, (i + 1) * WINDOW_DAYS, by))
    return { channel: split('channel'), location: split('location') }
  })

  // ── The owner view: this month so far (src/profit/ownerView.ts) ────────────
  const stock = computed<StockRow[]>(() => catalogue.value.map((product) => ({
    sku: product.sku,
    label: product.name,
    onHand: product.inventory,
    price: parseFloat(product.price),
    unitCost: costBySku.value.get(product.sku) ?? null,
  })))

  const ownerView = computed<OwnerView>(() => buildOwnerView(sales.value, stock.value, inputs.value, new Date(), undefined, undefined, adSpend))

  // Share one calculation across the dashboard's financial cards. Calendar
  // break-even, operational alerts and the watch list retain their own clocks.
  const viewFor = computed(() => {
    const rows = sales.value
    const inventory = stock.value
    const costs = inputs.value
    const cache = new Map<string, OwnerView>()
    return (from: number, days: number) => {
      const key = `${from}:${days}`
      const hit = cache.get(key)
      if (hit) return hit
      const current = { from, to: from + days }
      const previous = { from: current.to, to: current.to + days }
      const date = (back: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - back)
        .toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      const label = (range: typeof current) => days === 1 ? date(range.from) : `${date(range.to - 1)} – ${date(range.from)}`
      const period: OwnerPeriod = {
        current, days, daysInMonth: days, label: label(current), previousLabel: label(previous), previousMonth: '',
        compared: previous.to <= BUSINESS.historyDays ? { current, previous } : null,
      }
      // The line under each figure covers the range itself once it is longer than the usual 30 days.
      const view = buildOwnerView(rows, inventory, costs, today, period, Math.max(days, WINDOW_DAYS), adSpend)
      if (cache.size >= 12) cache.clear()
      cache.set(key, view)
      return view
    }
  })

  /** The whole business's statement for a window. */
  const statementFor = (window: ProfitWindow | 'goal'): Statement => window === 'goal' ? goalStatement.value : wholeStatements.value[window]
  /** Each sales channel's, or each store's, statement for a window: the largest first. */
  function groupsFor(window: ProfitWindow | 'goal', by: SplitBy): readonly ProfitGroup[] {
    if (window === 'goal') return by === 'channel' ? goalChannels.value : goalLocations.value
    return splitStatements.value[by][window]!
  }

  /**
   * Net revenue less cost of goods on some of the account's register sales, worked out as the statement does.
   * `period` is every register sale of the same dates: an item with no cost price is estimated from them.
   */
  function grossProfitOn(orders: readonly Order[], period: readonly Order[]): number {
    const facts = new Map(period.map((order) => [order.id, toFact(order, 0)]))
    const rows = orders.map((order) => facts.get(order.id) ?? toFact(order, 0))
    const { revenue, cogs } = buildStatement(rows, [...facts.values()], inputs.value, { whole: false, adSpend: adSpend(0, 0) }).detail
    return revenue.net - cogs.known - cogs.estimated
  }

  return {
    inputs,
    grossProfitOn,
    ownerView, viewFor,
    targets, hasGoals, goalPeriod, showKeptGoalPeriod, chooseGoalPeriod, calendar, progress, saveGoals, totalsFor,
    statementFor,
    groupsFor,
    saveOperating,
    setTaxRate,
    setShippingCost,
    fillSample,
    connectAccounting,
    disconnectAccounting,
    clearCosts,
  }
})
