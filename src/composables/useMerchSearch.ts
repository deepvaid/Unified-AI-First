// What a sales channel's shoppers find for a query, best first, as Merchandising shows it (Search
// preview, the Overview). A store with products of its own gives the storefront's own order; the
// others are ranked from their pins, rules, synonyms and blacklisted products.
import { computed } from 'vue'
import { explainStorefront, rankProducts, type RankedProduct } from '@/merchandising/searchPreview'
import { useCommerceStore } from '@/stores/useCommerce'
import { useMerchandisingStore, type MerchProduct } from '@/stores/useMerchandising'
import { catalogFor } from '@/storefront/catalog'
import { searchStore, type SearchRules } from '@/storefront/search'

export function useMerchSearch() {
  const store = useMerchandisingStore()
  const commerce = useCommerceStore()

  const catalog = computed(() => (store.ownData ? catalogFor(commerce.products, store.activeChannelId) : []))
  /** A store of its own reads only its own rules; the others share the sample rows the rest of Merchandising lists. */
  const rules = computed<SearchRules>(() => (store.ownData
    ? store.searchRulesFor(store.activeChannelId)
    : {
        synonyms: store.synonymList,
        redirects: store.redirectList,
        // As in the shop: a pin on a product that is sold out waits.
        pins: store.searchPinList.map((pin) => ({ ...pin, pinnedProductIds: pin.pinnedProductIds.filter((id) => store.pinIssue(id) !== 'sold_out') })),
        hiddenProductIds: store.blacklistedProductList.filter((row) => row.active).map((row) => row.productId),
      }))
  /** The storefront's search. On a channel without one it still says how the query reads and whether a redirect takes it. */
  const search = (query: string) => searchStore(query, catalog.value, rules.value)

  function rowsFor(query: string): RankedProduct<MerchProduct>[] {
    if (!store.ownData) return rankProducts({ products: store.merchProductList, rules: rules.value, merchRules: store.searchRuleList }, query)
    const result = search(query)
    // The same products as Merchandising lists them (photo, and the price the store's way), with what else the storefront's search reads.
    const products = store.merchProductList.map((product) => {
      const detail = catalog.value.find((p) => String(p.id) === product.id)?.detail
      return { ...product, subtitle: detail?.subtitle, description: detail?.description }
    })
    // Nothing typed is no search: the store's products in its own order, without the blacklisted ones.
    const ids = result.query
      ? result.products.map((p) => String(p.id))
      : products.map((p) => p.id).filter((id) => !rules.value.hiddenProductIds.includes(id))
    return explainStorefront(products, query, { ids, pinnedIds: result.pinnedIds.map(String), alsoSearched: result.alsoSearched })
  }

  return { catalog, rules, search, rowsFor }
}
