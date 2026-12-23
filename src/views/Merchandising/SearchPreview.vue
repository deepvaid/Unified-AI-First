<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import { useMerchLinks } from '@/composables/useMerchLinks'
import { explainStorefront, rankProducts, type RankedProduct } from '@/merchandising/searchPreview'
import { useCommerceStore } from '@/stores/useCommerce'
import { useMerchandisingStore, type MerchProduct } from '@/stores/useMerchandising'
import { useOnboardingStore } from '@/stores/useOnboarding'
import { useStoreThemesStore } from '@/stores/useStoreThemes'
import { catalogFor } from '@/storefront/catalog'
import { sellsParts } from '@/storefront/fitment'
import { partNumberSearch, partNumberTarget, searchStore, type SearchRules } from '@/storefront/search'
import MerchNotUsedNote from './MerchNotUsedNote.vue'
import SearchPreviewPanel from './SearchPreviewPanel.vue'

/**
 * Merchandising › Search › Search preview: the products a search lists for a query, each with its
 * rank, and a panel that says why it is there (SearchPreviewPanel.vue). Before anything is typed
 * the products are listed by popularity.
 *
 * For a store with products of its own the order is the one its shoppers get
 * (src/storefront/search.ts), so a pin, synonym, redirect or blacklisted product made here shows
 * before a shopper meets it, and the panel explains that order. On a store that sells parts
 * (Torqline) a part number typed whole opens its part, as on the storefront, unless a redirect
 * takes the same words. The other sales channels have no storefront search: their products are
 * ranked by src/merchandising/searchPreview.ts from the channel's pins, merchandising rules,
 * synonyms and blacklisted products, with sample figures.
 */
const store = useMerchandisingStore()
const commerce = useCommerceStore()
const themes = useStoreThemesStore()
const links = useMerchLinks()

// A link can bring the search with it (`?q=`). Clearing the field leaves it null.
const asked = useRoute().query.q
const search = ref<string | null>(typeof asked === 'string' ? asked : '')
const query = computed(() => search.value ?? '')

const catalog = computed(() => (store.ownData ? catalogFor(commerce.products, store.activeChannelId) : []))
/** A store of its own reads only its own rules; the others share the sample rows the rest of Merchandising lists. */
const rules = computed<SearchRules>(() => (store.ownData
  ? store.searchRulesFor(store.activeChannelId)
  : {
      synonyms: store.synonymList,
      redirects: store.redirectList,
      pins: store.searchPinList,
      hiddenProductIds: store.blacklistedProductList.filter((row) => row.active).map((row) => row.productId),
    }))
/** The storefront's search. On a channel without one it still says how the query reads and whether a redirect takes it. */
const result = computed(() => searchStore(query.value, catalog.value, rules.value))
/** The storefront looks up part numbers where the store sells parts on the sections drawing (StorefrontLayout's `sellsParts`). */
const parts = computed(() => themes.publishedThemeFor(store.activeChannelId)?.styles.drawing === 'sections' && sellsParts(catalog.value))
const part = computed(() => (parts.value ? partNumberSearch(query.value, catalog.value, rules.value) : undefined))

const rows = computed<RankedProduct<MerchProduct>[]>(() => {
  if (!store.ownData) return rankProducts({ products: store.merchProductList, rules: rules.value, merchRules: store.searchRuleList }, query.value)
  // The same products as Merchandising lists them (photo, and the price the store's way), with what else the storefront's search reads.
  const products = store.merchProductList.map((product) => {
    const detail = catalog.value.find((p) => String(p.id) === product.id)?.detail
    return { ...product, subtitle: detail?.subtitle, description: detail?.description }
  })
  // Nothing typed is no search: the store's products in its own order, without the blacklisted ones.
  const ids = result.value.query
    ? result.value.products.map((p) => String(p.id))
    : products.map((p) => p.id).filter((id) => !rules.value.hiddenProductIds.includes(id))
  return explainStorefront(products, query.value, { ids, pinnedIds: result.value.pinnedIds.map(String), alsoSearched: result.value.alsoSearched })
})
const pinnedCount = computed(() => rows.value.filter((row) => row.pinnedTo).length)
const tried = computed(() => [...new Set(store.searchPinList.map((pin) => pin.query).filter(Boolean))].slice(0, 4))

// The Get started step "Get search working": a search that finds something.
const onboarding = useOnboardingStore()
watch(() => !!result.value.query && rows.value.length > 0, (found) => { if (found && onboarding.statusFor('store-search') === 'pending') onboarding.complete('store-search') }, { immediate: true })

const opened = ref<RankedProduct<MerchProduct> | null>(null)
const panel = ref(false)
function open(row: RankedProduct<MerchProduct>) {
  opened.value = row
  panel.value = true
}
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Search preview" :subtitle="`What shoppers find when they search ${store.activeStore.domain}, and why each product ranks where it does`" />

    <!-- With products of its own the preview is the shop's own order; without, it ranks with the rules too. -->
    <MerchNotUsedNote v-if="!store.ownData" what="merchandising rules">This preview ranks with them, so shoppers can see a different order.</MerchNotUsedNote>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <v-text-field
        v-model="search"
        placeholder="Type what a shopper would search for"
        aria-label="Search query"
        prepend-inner-icon="search"
        clearable
        autofocus
        hide-details
      /><!-- hide-details: a query box, not a form field. It has no label and nothing to validate. -->
      <div v-if="tried.length" class="d-flex flex-wrap align-center ga-2 mt-3">
        <span class="text-caption text-medium-emphasis">Try a pinned search:</span>
        <v-chip v-for="term in tried" :key="term" size="small" variant="tonal" @click="search = term">{{ term }}</v-chip>
      </div>
      <p v-if="store.ownData" class="text-caption text-medium-emphasis mt-3 mb-0">Results follow this store's pins, synonyms, redirects{{ parts ? ', blacklisted products and part numbers' : ' and blacklisted products' }}, the same as on the storefront. Clicks and purchases are sample figures.</p>
      <p v-else class="text-caption text-medium-emphasis mt-3 mb-0">Results follow this store's pins, merchandising rules, synonyms, redirects and blacklisted products. All figures are sample data.</p>
    </v-card>

    <MpAlert v-if="result.redirectTo" tone="info" title="This search is redirected">
      Shoppers who search “{{ result.query }}” go straight to {{ result.redirectTo }} and see no results.
    </MpAlert>

    <MpAlert v-else-if="part" tone="info" title="This search is a part number">
      Shoppers who search “{{ result.query }}” go straight to {{ partNumberTarget(part) }}, the part with that number, and see no results.
    </MpAlert>

    <template v-else-if="rows.length">
      <p v-if="result.query" class="text-body-2 text-medium-emphasis mb-0" role="status">
        {{ rows.length }} {{ rows.length === 1 ? 'result' : 'results' }} for <span class="font-weight-medium text-high-emphasis">{{ result.query }}</span><template v-if="result.alsoSearched.length">, widened by a synonym to {{ result.alsoSearched.join(' and ') }}</template><template v-if="pinnedCount">, {{ pinnedCount }} pinned to the top</template>
      </p>

      <div class="preview-grid">
        <v-card v-for="row in rows" :key="row.product.id" flat border rounded="lg" class="result">
          <div class="result__media">
            <v-img :src="row.product.image" alt="" :aspect-ratio="1" cover>
              <template #placeholder>
                <div class="d-flex align-center justify-center h-100"><v-icon size="20" class="text-medium-emphasis">image</v-icon></div>
              </template>
            </v-img>
            <span class="result__rank"><span class="d-sr-only">Rank </span>{{ row.rank }}</span>
          </div>
          <div class="result__body">
            <!-- The card's one control: its name opens the panel, and its hit area is the whole card. -->
            <button type="button" class="result__open text-body-2 font-weight-medium" @click="open(row)">{{ row.product.title }}</button>
            <div class="d-flex align-center ga-2">
              <span class="text-body-2 font-weight-bold" :class="{ 'text-error': row.product.compareAt }">{{ row.product.priceLabel ?? `$${row.product.price}` }}</span>
              <s v-if="row.product.compareAt" class="text-caption text-medium-emphasis">{{ row.product.compareAtLabel ?? `$${row.product.compareAt}` }}</s>
            </div>
            <div v-if="row.pinnedTo" class="d-flex align-center ga-1 text-caption font-weight-medium text-primary">
              <v-icon size="14">pin</v-icon>Pinned to position {{ row.pinnedTo }}
            </div>
            <dl class="mp-label-value result__facts">
              <div><dt>ID</dt><dd>{{ row.product.id }}</dd></div>
              <div><dt>Stock</dt><dd>{{ row.product.qty.toLocaleString('en-US') }}</dd></div>
              <div><dt>Clicks</dt><dd>{{ row.clicks.toLocaleString('en-US') }}</dd></div>
              <div><dt>Purchases</dt><dd>{{ row.purchases.toLocaleString('en-US') }}</dd></div>
            </dl>
          </div>
        </v-card>
      </div>
    </template>

    <v-card v-else-if="result.query" flat border rounded="lg" class="mp-card-inset d-flex flex-column align-center">
      <MpEmptyState
        icon="search-x"
        :title="`No search preview available for “${result.query}”`"
        :description="`No products match “${result.query}” in your catalog. Consider adding products with relevant titles and tags, or check for typos in the search term.`"
        :heading-level="2"
      />
      <div class="text-body-2">
        <div class="font-weight-medium mb-2">Suggested actions:</div>
        <ul class="preview-suggested text-medium-emphasis">
          <li>
            Add <router-link class="mp-link" :to="links.to('MerchandisingChannelSynonyms')">synonyms</router-link>
            or <router-link class="mp-link" :to="links.to('MerchandisingChannelRedirects')">redirects</router-link> for this query
          </li>
          <!-- Not where the shop doesn't read merchandising rules yet. -->
          <li v-if="!store.ownShop">
            Create a <router-link class="mp-link" :to="links.to('MerchandisingChannelSearchDefaults', {}, { tab: 'rules' })">search merchandising rule</router-link>
            to surface related products
          </li>
          <li>Review your catalog for missing product tags</li>
        </ul>
      </div>
    </v-card>

    <v-card v-else flat border rounded="lg" class="mp-card-inset">
      <MpEmptyState icon="package-search" title="No products to search yet" description="Products show here once this store has a catalog." :heading-level="2" />
    </v-card>

    <SearchPreviewPanel v-model="panel" :row="opened" :query="result.query" />
  </div>
</template>

<style scoped>
.preview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--mp-component-card-gridMin), 1fr));
  gap: var(--mp-space-12);
}

.result {
  position: relative;
  display: flex;
  flex-direction: column;
}

.result:hover {
  border-color: var(--border-hover);
}

.result:has(.result__open:focus-visible) {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.result__media {
  position: relative;
  background: var(--surface-secondary);
  color: var(--on-surface);
}

.result__rank {
  position: absolute;
  bottom: var(--mp-space-8);
  left: var(--mp-space-8);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--mp-component-chip-height-md);
  height: var(--mp-component-chip-height-md);
  padding-inline: var(--mp-space-6);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-full);
  background: var(--surface-primary);
  color: var(--on-surface);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-bold);
  font-variant-numeric: tabular-nums;
}

.result__body {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  padding: var(--mp-component-card-paddingCompact);
}

.result__open {
  text-align: start;
  color: inherit;
  cursor: pointer;
}

/* The whole card opens the panel; the ring is drawn on the card. */
.result__open::after {
  content: '';
  position: absolute;
  inset: 0;
}

.result__open:focus-visible {
  outline: none;
}

.result__facts {
  gap: var(--mp-space-8) var(--mp-space-16);
  padding-top: var(--mp-space-8);
  border-top: 1px solid var(--border-subtle);
}

.preview-suggested {
  padding-inline-start: var(--mp-space-20);
}
</style>
