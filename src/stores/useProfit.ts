import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { CATALOGUE } from '@/business/catalogue'
import { PAID_SOURCES, type PaidSource } from '@/business/profile'
import { STORE_PRODUCTS } from '@/business/storeSales'
import {
  SAMPLE_OPERATING,
  SAMPLE_TAX_RATE,
  emptyInputs,
  readInputs,
  writeInputs,
  type AccountingProvider,
  type OperatingCosts,
  type ProfitInputs,
} from '@/profit/inputs'
import { paymentKindOf } from '@/profit/rates'
import { buildStatement, splitSales, type SaleFact, type SplitBy, type Statement } from '@/profit/statement'
import { useAccountsStore } from '@/stores/useAccounts'
import { daysAgoOf, useAnalyticsStore } from '@/stores/useAnalytics'
import { useCommerceStore, type Order } from '@/stores/useCommerce'
import { browserStorage } from '@/stores/demoKeep'
import { useRetailStore } from '@/stores/useRetail'

/** The two 30-day windows the account's orders cover in full: 0 is the last 30 days, 1 the 30 before. */
export type ProfitWindow = 0 | 1
export const WINDOW_DAYS = 30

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
  const analytics = useAnalyticsStore()
  const retail = useRetailStore()

  // ── Cost prices ────────────────────────────────────────────────────────────
  // What the shop pays for a product, by SKU: the web catalogue (src/business/catalogue.ts, where
  // seven products have none) and the stores' range (src/business/storeSales.ts).
  const costBySku = computed(() => {
    const costs = new Map<string, number>()
    commerce.products.forEach((product, index) => {
      const cost = CATALOGUE[index]?.cost
      if (cost !== undefined) costs.set(product.sku, cost)
    })
    for (const product of STORE_PRODUCTS) costs.set(product.sku, product.cost)
    return costs
  })

  // ── Orders as sale facts ───────────────────────────────────────────────────
  const isPaidSource = (source: string | undefined): source is PaidSource => PAID_SOURCES.includes(source as PaidSource)

  function toFact(order: Order): SaleFact {
    const kind = order.channelType === 'offline_store' ? 'store' : order.channelType === 'marketplace' ? 'marketplace' : 'web'
    const booked = parseFloat(order.total)
    // Paid for and kept. A cancelled, refunded or parked sale is on Sales Summary but is not revenue.
    const counts = order.paymentStatus === 'Paid' || order.paymentStatus === 'Partially Refunded'
    // A register adds sales tax on top of the shelf prices; a web order's total is goods plus shipping.
    const tax = counts ? Math.max(0, Math.round((booked - parseFloat(order.subtotal) - parseFloat(order.shipping)) * 100) / 100) : 0
    const source = analytics.orderSources.get(order.id)
    return {
      id: order.id,
      channel: order.salesChannel,
      kind,
      location: order.pos ? retail.locationName(order.pos.locationId) : null,
      booked,
      counts,
      tax,
      lines: counts
        ? order.lineItems.map((line) => {
            // A demo store's own product (it carries a product id) is not in the shop's catalogue.
            const unitCost = line.productId === undefined ? costBySku.value.get(line.sku) : undefined
            return {
              label: line.product,
              revenue: line.qty * parseFloat(line.price) * (1 - line.discountPct / 100),
              cost: unitCost === undefined ? null : unitCost * line.qty,
            }
          })
        : [],
      payment: kind === 'marketplace' ? 'marketplace' : paymentKindOf(order.paymentMethod),
      shipped: kind !== 'store' && order.fulfillmentStatus === 'Shipped',
      paidSource: isPaidSource(source) ? source : null,
    }
  }

  /** The sales of each window: today and the 29 days before, and the 30 days before those. */
  const facts = computed<[SaleFact[], SaleFact[]]>(() => {
    const windows: [SaleFact[], SaleFact[]] = [[], []]
    for (const order of commerce.orders) {
      const daysAgo = daysAgoOf(order.date)
      if (daysAgo < 0 || daysAgo >= WINDOW_DAYS * 2) continue
      windows[daysAgo < WINDOW_DAYS ? 0 : 1].push(toFact(order))
    }
    return windows
  })

  // ── What the merchant has told the report ──────────────────────────────────
  const inputs = ref<ProfitInputs>(readInputs(browserStorage(), accounts.activeId))
  watch(() => accounts.activeId, (accountId) => {
    inputs.value = readInputs(browserStorage(), accountId)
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
    keep({ ...inputs.value, operating: { ...SAMPLE_OPERATING }, taxRatePct: SAMPLE_TAX_RATE, accounting: null })
  }

  /** A connected accounting package brings the running costs and the tax rate. Simulated: no data leaves the browser. */
  function connectAccounting(provider: AccountingProvider) {
    keep({ ...inputs.value, operating: { ...SAMPLE_OPERATING }, taxRatePct: SAMPLE_TAX_RATE, accounting: provider })
  }

  /** The figures it brought stay, as the merchant's own. */
  function disconnectAccounting() {
    keep({ ...inputs.value, accounting: null })
  }

  /** Back to what the orders alone can tell. */
  function clearInputs() {
    keep(emptyInputs())
  }

  // ── Statements ─────────────────────────────────────────────────────────────
  const wholeStatements = computed<[Statement, Statement]>(() => [
    buildStatement(facts.value[0], facts.value[0], inputs.value, { whole: true, windowsAgo: 0 }),
    buildStatement(facts.value[1], facts.value[1], inputs.value, { whole: true, windowsAgo: 1 }),
  ])

  const splitStatements = computed(() => {
    const split = (window: ProfitWindow, by: SplitBy): ProfitGroup[] =>
      splitSales(facts.value[window], by).map((group) => ({
        label: group.label,
        statement: buildStatement(group.facts, facts.value[window], inputs.value, { whole: false, windowsAgo: window }),
      }))
    return {
      channel: [split(0, 'channel'), split(1, 'channel')] as const,
      location: [split(0, 'location'), split(1, 'location')] as const,
    }
  })

  /** The whole business's statement for a window. */
  const statementFor = (window: ProfitWindow): Statement => wholeStatements.value[window]
  /** Each sales channel's, or each store's, statement for a window: the largest first. */
  const groupsFor = (window: ProfitWindow, by: SplitBy): readonly ProfitGroup[] => splitStatements.value[by][window]

  return {
    inputs,
    statementFor,
    groupsFor,
    saveOperating,
    setTaxRate,
    setShippingCost,
    fillSample,
    connectAccounting,
    disconnectAccounting,
    clearInputs,
  }
})
