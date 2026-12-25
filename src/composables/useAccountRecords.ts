// What an account's lists show. The accounts that came with the prototype share one demo company; an
// account someone signed up for has only what was made in it, so a new trial starts empty instead of with
// 168 products and 38,000 orders of somebody else's. A record made in such an account carries its number
// (`accountId`); one a store brought (a theme's products) is told by the store.
import { computed, toRaw, toValue, type MaybeRefOrGetter } from 'vue'
import { useCommerceStore } from '@/stores/useCommerce'
import { useContactsStore } from '@/stores/useContacts'
import { usePlgStore } from '@/stores/usePlg'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'

export function useAccountRecords(accountId: MaybeRefOrGetter<string>) {
  const plg = usePlgStore()
  const salesChannels = useSalesChannelsStore()
  const commerce = useCommerceStore()

  /** Someone signed up for the account, so nothing of the demo company is in it. */
  const own = computed(() => plg.signedUp(toValue(accountId)))
  const myStores = computed(() => new Set(salesChannels.channelsForAccount(toValue(accountId)).map((channel) => channel.id)))
  /** The stores of the accounts signed up for in this browser, which the demo accounts do not list. */
  const signedUpStores = computed(() => new Set(salesChannels.channels.filter((channel) => plg.signedUp(channel.accountId)).map((channel) => channel.id)))

  /** Those of the account: by its number, or by the stores a row is in. The list itself when nothing has to be left out. */
  function rowsOf<T extends { accountId?: string }>(rows: T[], storesIn: (row: T) => readonly string[], scan: T[] = rows): T[] {
    if (own.value) return rows.filter((row) => row.accountId === toValue(accountId) || storesIn(row).some((id) => myStores.value.has(id)))
    const hidden = signedUpStores.value
    const theirs = (row: T) => !!row.accountId || (storesIn(row).length > 0 && storesIn(row).every((id) => hidden.has(id)))
    return rows.length && scan.some(theirs) ? rows.filter((row) => !theirs(row)) : rows
  }

  const products = computed(() => rowsOf(commerce.products, (product) => product.channelIds ?? []))
  // Looked through raw: there are 38,000, and whose an order is does not change.
  const orders = computed(() => rowsOf(commerce.orders, (order) => (order.channelId ? [order.channelId] : []), toRaw(commerce.orders)))
  const drafts = computed(() => rowsOf(commerce.draftOrders, () => []))

  /** The fulfillments of those orders. */
  const fulfillments = computed(() => {
    if (!own.value && orders.value === commerce.orders) return commerce.fulfillments
    const mine = new Set(orders.value.map((order) => order.id))
    return commerce.fulfillments.filter((item) => mine.has(item.orderId))
  })

  /** Stock of those products. What only the register sells is the demo company's. */
  const inventory = computed(() => {
    if (!own.value && products.value === commerce.products) return commerce.inventory
    const mine = new Set(products.value.map((product) => product.id))
    return commerce.inventory.filter((row) => (row.productId === undefined ? !own.value : mine.has(row.productId)))
  })

  /** Applications for a business account on the account's stores, and the companies approved there. */
  const onMyStores = ({ channelId }: { channelId: string }) => (own.value ? myStores.value.has(channelId) : !signedUpStores.value.has(channelId))
  const tradeApplications = computed(() => useTradeAccountsStore().applications.filter(onMyStores))
  const tradeCompanies = computed(() => useTradeAccountsStore().companies.filter(onMyStores))

  // The contacts are read when a page asks for them: the app bar and the menu use this too, and need none.
  const contacts = computed(() => {
    const everyone = useContactsStore().contacts
    if (own.value) {
      const shoppers = new Set(orders.value.map((order) => order.customer.email.toLowerCase()))
      return everyone.filter((contact) => contact.accountId === toValue(accountId) || shoppers.has(contact.email.toLowerCase()))
    }
    return everyone.length && toRaw(everyone).some((contact) => contact.accountId) ? everyone.filter((contact) => !contact.accountId) : everyone
  })

  return { own, products, orders, drafts, fulfillments, inventory, tradeApplications, tradeCompanies, contacts }
}
