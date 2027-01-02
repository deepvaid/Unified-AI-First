import { computed, toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import type { Company } from '@/b2b/companies'
import { quickOrderRows } from '@/b2b/ordering'
import { localMinuteKey, priceListsFor, termsOf } from '@/b2b/pricing'
import { visibleTo } from '@/b2b/productAccess'
import { staffPrice } from '@/b2b/staffOrder'
import { companyKeys } from '@/b2b/whoFor'
import { atPricesWithoutTax, listsWithoutTax, showsWithoutTax } from '@/b2b/tax'
import type { Money } from '@/maropay/money'
import { catalogFor } from '@/storefront/catalog'
import { formatStorePrice } from '@/storefront/price'
import { useCommerceStore } from '@/stores/useCommerce'
import { useProductExtrasStore } from '@/stores/useProductExtras'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { customersByNameIn } from './useCommercePlan'

/**
 * What staff sell a company, as its buyer finds it in the store: the products it sees, at its own prices, without the
 * tax its prices are shown without (`left`). For an order, a quote and an emailed order.
 */
export function useCompanyCatalog(accountId: MaybeRefOrGetter<string>, company: MaybeRefOrGetter<Company | undefined>, email: MaybeRefOrGetter<string | undefined>) {
  const commerce = useCommerceStore()
  const trade = useTradeAccountsStore()
  const extras = useProductExtrasStore()
  const channels = useSalesChannelsStore()

  const channel = computed(() => channels.channels.find(({ id }) => id === toValue(company)?.channelId))
  const currency = computed(() => channel.value?.webStore?.currency ?? 'USD')
  const format = (amount: Money) => formatStorePrice(amount, channel.value?.webStore?.locale)
  const left = computed(() => {
    const own = channel.value?.webStore?.tax
    const who = toValue(company)
    return who && own && showsWithoutTax(own, trade.settingsFor(who.channelId), trade.taxDecisionFor(who)) ? own : undefined
  })
  const sold = computed(() => {
    const who = toValue(company)
    const all = who ? visibleTo(catalogFor(commerce.products, who.channelId, true), trade.accessFor(who.channelId), { email: toValue(email), group: who.customerGroup, companies: companyKeys(who) }, customersByNameIn(toValue(accountId))) : []
    return left.value ? all.map((product) => atPricesWithoutTax(product, left.value!.ratePct, currency.value)) : all
  })
  const sellable = computed(() => quickOrderRows(sold.value).map((row) => ({ ...row, title: [row.name, row.variantTitle].filter(Boolean).join(', ') })))
  const lists = computed(() => {
    const who = toValue(company)
    const fitting = channel.value && who
      ? priceListsFor(extras.pricingConfigurations, { id: channel.value.id, name: channel.value.name }, { email: toValue(email), group: who.customerGroup, companies: companyKeys(who) }, localMinuteKey(Date.now()), customersByNameIn(toValue(accountId))) : []
    return left.value ? listsWithoutTax(fitting, left.value.ratePct, currency.value) : fitting
  })
  const termsFor = (line: { productId: number; variantId?: number }, usual: string) => termsOf(lists.value, usual, currency.value, line.productId, line.variantId)
  /** What one costs them when they buy this many: "41.00". */
  const unitPrice = (row: (typeof sellable.value)[number], qty: number): string =>
    staffPrice({ qty }, row.price, currency.value, termsFor({ productId: row.product.id, ...(row.variant && { variantId: row.variant.id }) }, row.price)).unit
  return { channel, currency, format, left, sold, sellable, termsFor, unitPrice }
}
