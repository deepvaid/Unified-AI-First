import { computed } from 'vue'
import router from '@/router'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { orderStatusOf } from '@/commerce/orderRules'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCommerceStore } from '@/stores/useCommerce'
import { useRbacStore } from '@/stores/useRbac'
import { useTicketsStore } from '@/stores/useTickets'
import { lowOnStock, todayRows, type TodayRow } from '@/davinci/today'
import { isAnswered } from '@/service/answer'

/**
 * What the shop needs from its people today, counted once: Da Vinci's start panel, its answer to "What needs
 * my attention today?" and the facts the advisor is given all read these, so they can never differ.
 */
export function useDaVinciToday() {
  const accounts = useAccountsStore()
  const commerce = useCommerceStore()
  const rbac = useRbacStore()
  /** The account's own orders and products: a new trial has none, whatever the demo company holds. */
  const { orders: records, products } = useAccountRecords(() => String(router.currentRoute.value.params.accountId ?? accounts.activeId))
  const may = (permission: string) => rbac.effectivePermissions(rbac.currentUserId).has(permission)

  const toSend = computed(() => records.value.filter(commerce.isToSend).length)
  const paymentDue = computed(() => records.value.filter((order) => ['Pending', 'Requires Action', 'Not Paid'].includes(order.paymentStatus)).length)
  const returns = computed(() => records.value.filter((order) => order.fulfillmentStatus === 'Return Requested' && orderStatusOf(order) !== 'Refunded').length)
  const low = computed(() => lowOnStock(products.value).length)
  // The list the Tickets page opens on for `?status=New&status=Open`.
  const liveTickets = computed(() => useTicketsStore().visibleTickets.filter((ticket) => ticket.status === 'New' || ticket.status === 'Open'))
  const toAnswer = computed(() => liveTickets.value.length)
  /** Of those, the ones whose customer has had no answer to what they wrote last. */
  const unanswered = computed(() => liveTickets.value.filter((ticket) => !isAnswered(ticket)).length)
  /** The day of the order that has waited longest, as yyyy-mm-dd. */
  const oldestToSend = computed(() => records.value.reduce<string | null>((oldest, order) => ((oldest === null || order.date < oldest) && commerce.isToSend(order) ? order.date : oldest), null))

  // The pages of orders and products open with either of them, as the router has it.
  const shop = computed(() => accounts.hasAnySubscription(['commerce', 'retail']))
  const seesOrders = computed(() => shop.value && may('commerce.orders.view'))
  const seesTickets = computed(() => accounts.hasSubscription('service') && may('service.tickets.view'))

  /** The ones with something in them, for this account and this person. */
  const rows = computed<TodayRow[]>(() => todayRows({
    toSend: seesOrders.value ? toSend.value : 0,
    returns: seesOrders.value ? returns.value : 0,
    paymentDue: seesOrders.value ? paymentDue.value : 0,
    low: shop.value && may('commerce.products.view') ? low.value : 0,
    toAnswer: seesTickets.value ? toAnswer.value : 0,
  }))

  /**
   * Whether "nothing is waiting" can be said here: there is something, or there are orders or tickets that could wait.
   * For a new trial, or a person who sees neither, nothing was counted, and nothing is said to be clear.
   */
  const counts = computed(() => rows.value.length > 0 || (seesOrders.value && records.value.length > 0) || (seesTickets.value && useTicketsStore().visibleTickets.length > 0))

  return { toSend, paymentDue, returns, low, toAnswer, unanswered, oldestToSend, counts, rows }
}
