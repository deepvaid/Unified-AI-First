<script setup lang="ts">
// The app store. Its front shows the three most used apps, the ones stores in the visitor's country use most, and every
// app by what a merchant wants done; a search, a category or "See all" turns it into one list. What is chosen is in the address, so Back from an app returns to
// the same list and a link can be shared.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import PartnerAppTile from '@/components/partners/PartnerAppTile.vue'
import { setPageTitle } from '@/composables/usePageTitle'
import type { AppQuery, AppSort } from '@/partners/appStore'
import { APP_SORTS, closestApps, everyApp, findApps, inAppStore, storeCategories, storeFront } from '@/partners/appStore'
import type { PartnerApp } from '@/partners/apps'
import { APP_CATEGORIES, appSlug, storesAt } from '@/partners/apps'
import { inDirectory } from '@/partners/profile'
import type { StoreCountry } from '@/partners/where'
import { STORE_COUNTRIES, countryOf, topAppsIn } from '@/partners/where'
import { usePartnerMarket } from '@/stores/usePartnerMarket'
import { isReturning } from '@/router/scroll'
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
/** The country somebody chose stays, whatever is asked next. */
const inFull = computed(() => ({ query: { show: 'all', country: route.query.country } }))
function ask(patch: Partial<AppQuery>) {
  const { text: words, category, free, sort } = { ...query.value, ...patch }
  // Clearing a search or a category from the front goes back to it; the list's own choices stay in the list.
  const inList = route.query.show === 'all' || 'free' in patch || 'sort' in patch
  // From the front it is a step of its own, so that Back returns to the front.
  void router[atFront.value ? 'push' : 'replace']({ query: { country: route.query.country, ...(inList && { show: 'all' }), ...(words && { q: words }), ...(category && { category }), ...(free && { free: '1' }), ...(sort !== 'popular' && { sort }) } })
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

/** The front, until something is asked for. */
const atFront = computed(() => !narrowed.value && route.query.show !== 'all')
const front = computed(() => storeFront(network.apps))
/** Whole rows only: three in a goal of its own, two in one that shares its row. */
const goals = computed(() => front.value.goals.map((goal, i) => ({ ...goal, shown: goal.apps.slice(0, i < 2 ? 3 : 2) })))
// The front and the list are one page to the router, which keeps the place: each opens at its top.
watch(atFront, () => { if (!isReturning()) window.scrollTo({ top: 0 }) }, { flush: 'post' })
const inWords = (name: StoreCountry) => (name.startsWith('United') ? `the ${name}` : name)
const pageOf = (app: PartnerApp) => ({ name: 'PartnerAppPage', params: { slug: appSlug(app) } })
const onTop = computed(() => new Set(front.value.top.map(({ app }) => app.id)))
/** Where the visitor is, until another country is chosen. */
const here = countryOf(Intl.DateTimeFormat().resolvedOptions().timeZone)
const country = computed({
  get: () => STORE_COUNTRIES.find((name) => name === route.query.country) ?? here,
  set: (name: StoreCountry) => void router.replace({ query: { ...route.query, country: name === here ? undefined : name } }),
})
const nearby = computed(() => topAppsIn(network.apps, country.value))
const agencyCount = computed(() => network.agencies.filter(({ profile }) => inDirectory(profile)).length)
</script>

<template>
  <div class="pm-page store">
    <header class="store-head">
      <div>
        <h1 class="mp-display-sm">Apps for your store</h1>
        <p class="pm-head__line">Made by Maropost partners, and tested by us before you can install them.</p>
      </div>
      <div class="store-find">
        <v-text-field v-model="text" aria-label="Search apps" placeholder="Search apps, such as delivery or reviews" prepend-inner-icon="search" clearable hide-details />
        <v-select class="store-find__category" :model-value="query.category" :items="[{ title: 'All categories', value: '' }, ...categories.map(({ name }) => ({ title: name, value: name }))]" aria-label="Category" hide-details @update:model-value="(category: string) => ask({ category })" />
        <v-checkbox :model-value="query.free" label="Has a free plan" hide-details @update:model-value="(on) => ask({ free: !!on })" />
      </div>
    </header>
    <p class="d-sr-only" role="status">{{ atFront ? '' : says }}</p>

    <template v-if="atFront">
      <div class="store-goals">
        <section v-if="front.top.length" class="store-goal">
          <header><h2>Top apps</h2><p>What stores use most</p></header>
          <ul class="store-tiles store-tiles--three">
            <li v-for="({ app }, i) in front.top" :key="app.id"><PartnerAppTile :app="app" :density="i ? 'compact' : 'default'" :stores="storesAt(app)" :installed="app.id in market.installs" :to="pageOf(app)" /></li>
          </ul>
        </section>

        <section v-if="nearby.length" class="store-goal store-band">
          <div class="store-near">
            <header>
              <div><h2>Top apps in {{ inWords(country) }}</h2><p>What stores there use most</p></div>
              <v-select v-model="country" :items="[...STORE_COUNTRIES]" aria-label="Country" hide-details />
            </header>
            <ol class="store-tiles">
              <li v-for="{ app, stores } in nearby" :key="app.id"><PartnerAppTile :app="app" shows="none" :stores="stores" :installed="app.id in market.installs" :to="pageOf(app)" /></li>
            </ol>
          </div>
        </section>

        <section v-for="(goal, i) in goals.slice(0, 2)" :key="goal.title" class="store-goal" :class="{ 'store-band': i % 2 }">
          <header><h2>{{ goal.title }}</h2><p>{{ goal.line }}<RouterLink v-if="goal.apps.length > goal.shown.length" :to="inFull" class="mp-link">{{ goal.apps.length - goal.shown.length }} more</RouterLink></p></header>
          <ul class="store-tiles" :class="goal.shown.length < 3 ? 'store-tiles--two' : 'store-tiles--three'">
            <li v-for="{ app } in goal.shown" :key="app.id"><PartnerAppTile :app="app" :shows="onTop.has(app.id) ? 'inside' : 'store'" :density="goal.shown.length < 3 ? 'default' : 'compact'" :installed="app.id in market.installs" :to="pageOf(app)" /></li>
          </ul>
        </section>

        <div class="store-pair">
          <section v-for="goal in goals.slice(2)" :key="goal.title" class="store-goal">
            <header><h2>{{ goal.title }}</h2><p>{{ goal.line }}<RouterLink v-if="goal.apps.length > goal.shown.length" :to="inFull" class="mp-link">{{ goal.apps.length - goal.shown.length }} more</RouterLink></p></header>
            <ul class="store-tiles store-tiles--two">
              <li v-for="{ app } in goal.shown" :key="app.id"><PartnerAppTile :app="app" :shows="onTop.has(app.id) ? 'inside' : 'store'" density="compact" :installed="app.id in market.installs" :to="pageOf(app)" /></li>
            </ul>
          </section>
        </div>
      </div>

      <div class="store-all"><v-btn variant="outlined" :active="false" :to="inFull">See all {{ total }} apps in one list</v-btn></div>

      <section class="store-agency store-band" aria-labelledby="store-agency">
        <img src="/partners/people/agency-visit.jpg" alt="A shop owner and a designer look at a laptop together on the shop's counter" width="1600" height="1073" loading="lazy">
        <div>
          <h2 id="store-agency">Rather have someone set it up with you?</h2>
          <p>{{ agencyCount }} agencies know Maropost stores well. They build, move and look after them, and each shows its work and its prices.</p>
          <v-btn variant="outlined" :to="{ name: 'PartnerDirectory' }">Find an agency</v-btn>
        </div>
      </section>
    </template>

    <template v-else>
      <div class="pm-found">
        <span class="store-says"><span aria-hidden="true">{{ says }}</span><RouterLink :to="{ name: 'PartnerAppStore', query: { country: route.query.country } }" class="mp-link">Back to the start</RouterLink></span>
        <v-select v-if="shown.length > 1 && !closest.length" :model-value="query.sort" :items="APP_SORTS" aria-label="Sort apps" class="pm-sort" hide-details @update:model-value="(sort: AppSort) => ask({ sort })" />
      </div>

      <ul v-if="shown.length" class="store-tiles">
        <li v-for="{ app, company } in shown" :key="app.id"><PartnerAppTile :app="app" :maker="company.name" :heading-level="2" :density="shown.length > 3 ? 'compact' : 'default'" :installed="app.id in market.installs" :to="pageOf(app)" /></li>
      </ul>
      <template v-else>
        <v-card flat border rounded="lg">
          <MpEmptyState icon="search" title="No app fits that" description="Try fewer words, another category, or all plans." :action-label="narrowed ? 'Show all apps' : undefined" @action="router.replace(inFull)" />
        </v-card>
        <section v-if="total" class="store-goal">
          <header><h2>What most stores use</h2></header>
          <ul class="store-tiles">
            <li v-for="{ app } in findApps(network.apps, everyApp()).slice(0, 3)" :key="app.id"><PartnerAppTile :app="app" density="compact" :installed="app.id in market.installs" :to="pageOf(app)" /></li>
          </ul>
        </section>
      </template>
    </template>
  </div>
</template>

<style scoped lang="scss">
@use '@/design-tokens/generated/variables' as *;
@use './market';

/* On white from the bar to the foot of the page, and from edge to edge, for the grey of every second section to show on. */
.store {
  gap: var(--mp-space-32);
  background: var(--surface-primary);
  color: var(--on-surface);
  box-shadow: 0 0 0 100vmax var(--surface-primary);
  clip-path: inset(calc(-1 * var(--pm-main-start)) -100vmax calc(-1 * var(--pm-main-end)));
}

.store-head {
  display: grid;
  gap: var(--mp-space-20);

  h1 {
    margin-bottom: var(--mp-space-6);
  }
}

.store-find {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--mp-space-12);
}

.store-goals {
  display: grid;
  gap: var(--mp-space-48);
}

.store-goal header {
  margin-bottom: var(--mp-space-20);

  h2 {
    margin: 0;
    font-size: var(--mp-fontSize-20);
    font-weight: var(--mp-fontWeight-semibold);
    letter-spacing: var(--mp-letterSpacing-snug);
  }

  p {
    margin: 0;
    color: var(--on-surface-muted);
    font-size: var(--mp-fontSize-14);
    text-wrap: pretty;
  }

  a {
    margin-left: var(--mp-space-12);
  }
}

.store-tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mp-space-32) var(--mp-space-24);
  margin: 0;
  padding: 0;
  list-style: none;
}

/* Every second section stands on a soft grey, from edge to edge, so that one reads where the next begins. */
.store-band {
  padding-block: var(--mp-space-48);
  background: var(--surface-canvas);
  color: var(--on-surface);
  box-shadow: 0 0 0 100vmax var(--surface-canvas);
  clip-path: inset(0 -100vmax);
}

/* A list of names, in one frame with the country they are for. */
.store-near {
  padding: var(--mp-space-24);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-primary);
  color: var(--on-surface);

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--mp-space-12);
  }

  .v-input {
    flex: 0 1 var(--mp-component-menu-minWidth);
  }
}

.store-tiles--two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.store-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-48) var(--mp-space-24);
}

.store-all {
  display: flex;
  justify-content: center;
}

.store-agency {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  align-items: center;
  gap: var(--mp-space-48);
  /* Down to the foot of the page. */
  margin-block: var(--mp-space-16) calc(-1 * var(--pm-main-end));

  img {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 16 / 9;
    border-radius: var(--mp-component-card-radius);
    object-fit: cover;
    object-position: 50% 40%;
  }

  h2 {
    margin: 0;
    font-size: var(--mp-fontSize-24);
    font-weight: var(--mp-fontWeight-semibold);
    letter-spacing: var(--mp-letterSpacing-tight);
    line-height: 1.25;
    text-wrap: balance;
  }

  p {
    margin: var(--mp-space-12) 0 var(--mp-space-20);
    color: var(--on-surface-muted);
    font-size: var(--mp-fontSize-16);
  }
}

.store-says {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--mp-space-16);
}

@media (max-width: $mp-layout-breakpointSplit) {
  .store-tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  /* Three stay side by side: in two columns the third stands alone beside a hole. */
  .store-tiles--three {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .store-pair,
  .store-agency {
    grid-template-columns: minmax(0, 1fr);
  }

  .store-agency {
    gap: var(--mp-space-20);
  }
}

@media (max-width: $mp-layout-breakpointCompact) {
  .store-goals {
    gap: var(--mp-space-40);
  }

  .store-band {
    padding-block: var(--mp-space-40);
  }

  .store-tiles,
  .store-find {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
