import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { byGiver, byItem, byReason, refundTotals, refundsOf, saleOf } from '@/commerce/refundReport'
import type { Names, RefundRow, SaleRow } from '@/commerce/refundReport'
import { DEFAULT_REFUND_REASONS, isReasonsByAccount } from '@/commerce/refunds'
import type { RefundReason } from '@/commerce/refunds'
import { slotAt } from '@/storefront/demoStorage'
import { useAccountsStore } from '@/stores/useAccounts'
import { comparableDays, daysAgoOf, isWithinRange, type DateRangeValue } from '@/stores/useAnalytics'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useCommerceStore } from '@/stores/useCommerce'
import { browserStorage, keepInBrowser } from '@/stores/demoKeep'
import { useRetailStore } from '@/stores/useRetail'

// The Refunds report (Analytics › Refunds) and the reasons a refund can be given for. The rules are
// pure, in src/commerce/refunds.ts and refundReport.ts; this turns the account's orders into the rows
// they work on, and keeps the account's own list of reasons in the browser.
export const useRefundsStore = defineStore('refunds', () => {
  const accounts = useAccountsStore()
  const commerce = useCommerceStore()
  // The demo company's, as its Sales Orders lists them: without those of an account signed up for in this browser.
  const { orders: companyOrders } = useAccountRecords('')
  const retail = useRetailStore()

  // ── Reasons ────────────────────────────────────────────────────────────────
  const reasonsSlot = slotAt('mp.commerce.refund-reasons.v1', browserStorage(), isReasonsByAccount)
  const reasonsByAccount = ref<Record<string, RefundReason[]>>(reasonsSlot.load() ?? {})
  keepInBrowser(reasonsSlot, () => reasonsByAccount.value, (saved) => { reasonsByAccount.value = saved ?? {} })

  /** What the register, an order and a ticket offer when a refund is given. */
  const reasons = computed<readonly RefundReason[]>(() => reasonsByAccount.value[accounts.activeId] ?? DEFAULT_REFUND_REASONS)

  /** Refunds already given keep the reason they were given for. */
  function saveReasons(list: readonly RefundReason[]): void {
    reasonsByAccount.value = { ...reasonsByAccount.value, [accounts.activeId]: list.map(({ label, restock }) => ({ label: label.trim(), restock })) }
  }

  // ── Refunds and the sales they are measured against ────────────────────────
  const names: Names = { staff: retail.staffName, location: retail.locationName }

  const refunds = computed<RefundRow[]>(() => companyOrders.value
    .flatMap((order) => refundsOf(order, names).reverse())
    .sort((a, b) => b.day.localeCompare(a.day) || b.orderId - a.orderId))
  const sales = computed<SaleRow[]>(() => companyOrders.value.flatMap((order) => saleOf(order, names) ?? []))

  /** Where a refund can be for: the stores, then the online sales channels, as the orders name them. */
  const places = computed(() => {
    const stores = new Set(commerce.posOrders.map((order) => retail.locationName(order.pos!.locationId)))
    const online = new Set(sales.value.map((sale) => sale.place).filter((place) => !stores.has(place)))
    return { stores: [...stores].sort(), online: [...online].sort() }
  })

  /** The report for a period, for one place or (null) all of them. */
  function report(range: DateRangeValue, place: string | null) {
    const here = (row: { place: string }): boolean => place === null || row.place === place
    const days = new Map<string, boolean>()
    const inRange = (day: string): boolean => {
      if (!days.has(day)) days.set(day, isWithinRange(day, range))
      return days.get(day)!
    }
    const rows = refunds.value.filter((row) => here(row) && inRange(row.day))
    const sold = sales.value.filter((sale) => here(sale) && inRange(sale.day))
    const length = comparableDays(range)
    const before = (day: string): boolean => {
      const daysAgo = daysAgoOf(day)
      return daysAgo >= length! && daysAgo < length! * 2
    }
    return {
      rows,
      totals: refundTotals(rows, sold),
      /** The same length of time just before. Null for a period that has none to compare. */
      prior: length === null ? null : refundTotals(refunds.value.filter((row) => here(row) && before(row.day)), sales.value.filter((sale) => here(sale) && before(sale.day))),
      reasons: byReason(rows),
      givers: byGiver(rows, sold),
      items: byItem(rows),
    }
  }

  return { reasons, saveReasons, refunds, places, report }
})
