<script setup lang="ts">
// The app store: every live app, found by a search, a category, a free plan and an order. What is chosen is in
// the address, so Back from an app returns to the same list and a link can be shared.
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import PartnerAppCard from '@/components/partners/PartnerAppCard.vue'
import { setPageTitle } from '@/composables/usePageTitle'
import type { AppQuery, AppSort } from '@/partners/appStore'
import { APP_SORTS, closestApps, findApps, inAppStore, storeCategories } from '@/partners/appStore'
import { APP_CATEGORIES, appSlug } from '@/partners/apps'
import { usePartnerMarket } from '@/stores/usePartnerMarket'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'

const route = useRoute()
const router = useRouter()
const market = usePartnerMarket()
const network = usePartnerNetwork()
setPageTitle('App store')

const query = computed((): AppQuery => {
  const { q, category, free, sort } = route.query
  return {
    text: typeof q === 'string' ? q : '',
    category: APP_CATEGORIES.find((name) => name === category) ?? '',
    free: free === '1',
    sort: APP_SORTS.find((one) => one.value === sort)?.value ?? 'popular',
  }
})
function ask(patch: Partial<AppQuery>) {
  const { text: words, category, free, sort } = { ...query.value, ...patch }
  void router.replace({ query: { ...(words && { q: words }), ...(category && { category }), ...(free && { free: '1' }), ...(sort !== 'popular' && { sort }) } })
}
// The field keeps what is being typed; the address follows it.
const text = ref<string | null>(query.value.text)
watch(text, (typed) => { if ((typed ?? '') !== query.value.text) ask({ text: typed ?? '' }) })
watch(() => query.value.text, (words) => { if (words !== (text.value ?? '')) text.value = words })

const found = computed(() => findApps(network.apps, query.value))
/** In place of nothing found, in an order of their own. */
const closest = computed(() => closestApps(network.apps, query.value))
const shown = computed(() => (closest.value.length ? closest.value : found.value))
const categories = computed(() => storeCategories(network.apps))
const total = computed(() => inAppStore(network.apps).length)
const says = computed(() => {
  if (closest.value.length) return `No app has all of those words. ${closest.value.length === 1 ? 'This one comes' : 'These come'} closest.`
  return found.value.length === total.value ? `${total.value} apps` : `${found.value.length} of ${total.value} apps`
})
const narrowed = computed(() => !!(query.value.text || query.value.category || query.value.free))

// On a phone the categories are one row that scrolls: the chosen one is in sight when the page opens.
const row = ref<HTMLElement | null>(null)
onMounted(() => row.value?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' }))
</script>

<template>
  <div class="pm-page">
    <header class="pm-head">
      <h1 class="mp-display-sm">Apps for your store</h1>
      <p class="pm-head__line">Made by Maropost partners, and tested by us before you can install them.</p>
      <v-text-field v-model="text" class="pm-search" aria-label="Search apps" placeholder="Search apps, such as delivery or reviews" prepend-inner-icon="search" clearable hide-details />
    </header>

    <div ref="row" class="store-categories" role="group" aria-label="Category">
      <button type="button" class="store-categories__one" :aria-pressed="!query.category" @click="ask({ category: '' })">All</button>
      <button v-for="category in categories" :key="category.name" type="button" class="store-categories__one" :aria-pressed="query.category === category.name" @click="ask({ category: category.name })">{{ category.name }}</button>
    </div>

    <div class="pm-found">
      <span role="status">{{ says }}</span>
      <div class="d-flex align-center gap-3">
        <v-checkbox :model-value="query.free" label="Has a free plan" hide-details @update:model-value="(on) => ask({ free: !!on })" />
        <v-select v-if="!closest.length" :model-value="query.sort" :items="APP_SORTS" aria-label="Sort apps" class="pm-sort" hide-details @update:model-value="(sort: AppSort) => ask({ sort })" />
      </div>
    </div>

    <ul v-if="shown.length" class="pm-grid store-list">
      <li v-for="{ app, company } in shown" :key="app.id">
        <PartnerAppCard :name="app.name" :maker="company.name" :look="app.look" :summary="app.summary" :pictures="app.pictures" :plans="app.plans" :reviews="app.reviews" :installed="app.id in market.installs" :to="{ name: 'PartnerAppPage', params: { slug: appSlug(app) } }" class="h-100" />
      </li>
    </ul>
    <v-card v-else flat border rounded="lg">
      <MpEmptyState icon="search" title="No app fits that" description="Try fewer words, another category, or all plans." :action-label="narrowed ? 'Show all apps' : undefined" @action="router.replace({ query: {} })" />
    </v-card>
  </div>
</template>

<style scoped lang="scss">
@use './market';

.store-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.store-categories {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
}

.store-categories__one {
  min-height: var(--mp-component-control-height);
  padding-inline: var(--mp-space-16);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-radius-full);
  background: var(--surface-primary);
  color: var(--on-surface);
  font: inherit;
  font-size: var(--mp-fontSize-14);
  cursor: pointer;
}

.store-categories__one:hover {
  border-color: var(--border-hover);
}

.store-categories__one[aria-pressed='true'] {
  border-color: var(--accent-default);
  background: var(--accent-container);
  color: var(--accent-on-container);
  font-weight: var(--mp-fontWeight-medium);
}

.store-categories__one:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

/* One row, out to the edges of the screen, so that the apps start higher. */
@media (max-width: 600px) {
  .store-categories {
    flex-wrap: nowrap;
    margin: calc(-1 * var(--mp-space-4)) calc(-1 * var(--mp-space-16));
    padding: var(--mp-space-4) var(--mp-space-16);
    overflow-x: auto;
    scrollbar-width: none;
  }

  .store-categories__one {
    flex: none;
  }
}
</style>
