// A customer's orders beside a ticket. In an account someone signed up for only its own: another account's
// store can have a shopper with the same email.
import type { MaybeRefOrGetter } from 'vue'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useCommerceStore, type Order } from '@/stores/useCommerce'

/** Their orders, newest first. */
export function useCustomerOrders(accountId: MaybeRefOrGetter<string>): (email: string) => Order[] {
  const commerce = useCommerceStore()
  const { own, orders } = useAccountRecords(accountId)
  return (email) => {
    const all = commerce.ordersForCustomer(email)
    if (!own.value) return all
    const mine = new Set(orders.value.map((order) => order.id))
    return all.filter((order) => mine.has(order.id))
  }
}
