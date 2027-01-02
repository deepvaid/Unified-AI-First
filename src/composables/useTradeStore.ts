import { computed, toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { formatStorePrice } from '@/storefront/price'
import type { Money } from '@/maropay/money'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'

/** Which store a B2B page is about: `?store=` in the address, else the first that has invoices. Only stores that take business accounts. */
export function useTradeStore(accountId: MaybeRefOrGetter<string>) {
  const route = useRoute()
  const router = useRouter()
  const trade = useTradeAccountsStore()
  const channels = useSalesChannelsStore()
  const stores = computed(() => channels.channelsForAccount(toValue(accountId)).filter(({ id }) => trade.settingsFor(id).enabled))
  const store = computed(() => stores.value.find(({ id }) => id === route.query.store) ?? stores.value.find(({ id }) => trade.records[id]?.invoices.length) ?? stores.value[0])
  const storeId = computed(() => store.value?.id ?? '')
  const currency = computed(() => store.value?.webStore?.currency ?? 'USD')
  const format = (amount: Money) => formatStorePrice(amount, store.value?.webStore?.locale)
  const choose = (id: string) => router.replace({ query: { ...route.query, store: id } })
  return { stores, store, storeId, currency, format, choose }
}
