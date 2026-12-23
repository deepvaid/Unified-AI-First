// The products, orders and contacts an account's lists show. The accounts that came with the prototype
// share one demo company; an account someone signed up for has only what was made in it, so a new trial
// starts empty instead of with 168 products and 38,000 orders of somebody else's.
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useCommerceStore } from '@/stores/useCommerce'
import { useContactsStore } from '@/stores/useContacts'
import { usePlgStore } from '@/stores/usePlg'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'

export function useAccountRecords(accountId: MaybeRefOrGetter<string>) {
  const plg = usePlgStore()
  const salesChannels = useSalesChannelsStore()
  const commerce = useCommerceStore()
  const contactStore = useContactsStore()

  /** Someone signed up for the account, so nothing of the demo company is in it. */
  const own = computed(() => plg.signedUp(toValue(accountId)))
  const myStores = computed(() => new Set(salesChannels.channelsForAccount(toValue(accountId)).map((channel) => channel.id)))
  /** The stores of the accounts signed up for in this browser, which the demo accounts do not list. */
  const signedUpStores = computed(() => new Set(salesChannels.channels.filter((channel) => plg.signedUp(channel.accountId)).map((channel) => channel.id)))

  const products = computed(() => {
    if (own.value) return commerce.products.filter((product) => product.channelIds?.some((id) => myStores.value.has(id)))
    const hidden = signedUpStores.value
    return hidden.size ? commerce.products.filter((product) => !product.channelIds?.length || product.channelIds.some((id) => !hidden.has(id))) : commerce.products
  })

  const orders = computed(() => {
    if (own.value) return commerce.orders.filter((order) => !!order.channelId && myStores.value.has(order.channelId))
    const hidden = signedUpStores.value
    return hidden.size ? commerce.orders.filter((order) => !order.channelId || !hidden.has(order.channelId)) : commerce.orders
  })

  const contacts = computed(() => {
    if (own.value) {
      const shoppers = new Set(orders.value.map((order) => order.customer.email.toLowerCase()))
      return contactStore.contacts.filter((contact) => contact.accountId === toValue(accountId) || shoppers.has(contact.email.toLowerCase()))
    }
    return contactStore.contacts.some((contact) => contact.accountId) ? contactStore.contacts.filter((contact) => !contact.accountId) : contactStore.contacts
  })

  return { own, products, orders, contacts }
}
