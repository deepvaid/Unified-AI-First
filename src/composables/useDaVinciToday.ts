import { computed } from 'vue'
import { orderStatusOf } from '@/commerce/orderRules'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCommerceStore } from '@/stores/useCommerce'
import { useRbacStore } from '@/stores/useRbac'
import { lowOnStock, todayRows, type TodayRow } from '@/davinci/today'

/**
 * What the shop needs from its people today, counted once: Da Vinci's start panel, its answer to "What needs
 * my attention today?" and the facts the advisor is given all read these, so they can never differ.
 */
export function useDaVinciToday() {
  const accounts = useAccountsStore()
  const commerce = useCommerceStore()
  const rbac = useRbacStore()
  const may = (permission: string) => rbac.effectivePermissions(rbac.currentUserId).has(permission)

  const toSend = computed(() => commerce.orders.filter(commerce.isToSend).length)
  const paymentDue = computed(() => commerce.orders.filter((order) => ['Pending', 'Requires Action', 'Not Paid'].includes(order.paymentStatus)).length)
  const returns = computed(() => commerce.orders.filter((order) => order.fulfillmentStatus === 'Return Requested' && orderStatusOf(order) !== 'Refunded').length)
  const low = computed(() => lowOnStock(commerce.products).length)

  /** The ones with something in them, for this account and this person. Empty without Commerce. */
  const rows = computed<TodayRow[]>(() => {
    if (!accounts.hasSubscription('commerce')) return []
    const orders = may('commerce.orders.view')
    return todayRows({
      toSend: orders ? toSend.value : 0,
      returns: orders ? returns.value : 0,
      paymentDue: orders ? paymentDue.value : 0,
      low: may('commerce.products.view') ? low.value : 0,
    })
  })

  return { toSend, paymentDue, returns, low, rows }
}
