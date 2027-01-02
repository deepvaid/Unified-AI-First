<script setup lang="ts">
// The app store. Its front shows the most used app and the others by what a merchant wants done; a search, a
// category or "See all" turns it into one list. What is chosen is in the address, so Back from an app returns to
// the same list and a link can be shared.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import PartnerAppTile from '@/components/partners/PartnerAppTile.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import PartnerRating from '@/components/partners/PartnerRating.vue'
import { setPageTitle } from '@/composables/usePageTitle'
import type { AppQuery, AppSort } from '@/partners/appStore'
import { storePicture } from '@/partners/pictures'
import { APP_SORTS, closestApps, everyApp, findApps, inAppStore, storeCategories, storeFront } from '@/partners/appStore'
import type { PartnerApp } from '@/partners/apps'
import { APP_CATEGORIES, appSlug, priceFrom, storesAt } from '@/partners/apps'
import { ratingOf } from '@/partners/model'
import { inDirectory } from '@/partners/profile'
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
function ask(patch: Partial<AppQuery>) {
  const { text: words, category, free, sort } = { ...query.value, ...patch }
  // Clearing a search or a category from the front goes back to it; the list's own choices stay in the list.
  const inList = route.query.show === 'all' || 'free' in patch || 'sort' in patch
  // From the front it is a step of its own, so that Back returns to the front.
  void router[atFront.value ? 'push' : 'replace']({ query: { ...(inList && { show: 'all' }), ...(words && { q: words }), ...(category && { category }), ...(free && { free: '1' }), ...(sort !== 'popular' && { sort }) } })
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
const pageOf = (app: PartnerApp) => ({ name: 'PartnerAppPage', params: { slug: appSlug(app) } })
/** What a store says about the most used app: its best review. */
const praise = computed(() => [...(front.value.most?.app.reviews ?? [])].sort((a, b) => b.rating - a.rating)[0])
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
      <section v-if="front.most" class="store-most" aria-labelledby="store-most">
        <div class="store-most__words">
          <p class="store-most__why">Used by more stores than any other app</p>
          <div class="store-most__name">
            <PartnerMark :look="front.most.app.look" />
            <div>
              <h2 id="store-most">{{ front.most.app.name }}</h2>
              <PartnerRating v-if="ratingOf(front.most.app.reviews)" :average="ratingOf(front.most.app.reviews)!.average" :count="ratingOf(front.most.app.reviews)!.count" />
            </div>
          </div>
          <p class="store-most__line">{{ front.most.app.summary }}</p>
          <blockquote v-if="praise">“{{ praise.text }}”<cite>{{ praise.store }}</cite></blockquote>
          <div class="store-most__do">
            <v-btn color="primary" :to="pageOf(front.most.app)">See the app</v-btn>
            <span>{{ priceFrom(front.most.app.plans) }} · {{ storesAt(front.most.app).toLocaleString('en-US') }} stores</span>
          </div>
        </div>
        <img :src="storePicture(front.most.app)" :alt="`${front.most.app.name} at work in a store`" class="store-most__picture" width="640" height="400">
      </section>

      <div class="store-goals">
        <section v-for="goal in goals.slice(0, 2)" :key="goal.title" class="store-goal">
          <header><h2>{{ goal.title }}</h2><p>{{ goal.line }}<RouterLink v-if="goal.apps.length > goal.shown.length" :to="{ query: { show: 'all' } }" class="mp-link">{{ goal.apps.length - goal.shown.length }} more</RouterLink></p></header>
          <ul class="store-tiles" :class="{ 'store-tiles--two': goal.shown.length < 3 }">
            <li v-for="{ app } in goal.shown" :key="app.id"><PartnerAppTile :app="app" :density="goal.shown.length < 3 ? 'default' : 'compact'" :installed="app.id in market.installs" :to="pageOf(app)" /></li>
          </ul>
        </section>

        <div class="store-pair">
          <section v-for="goal in goals.slice(2)" :key="goal.title" class="store-goal">
            <header><h2>{{ goal.title }}</h2><p>{{ goal.line }}<RouterLink v-if="goal.apps.length > goal.shown.length" :to="{ query: { show: 'all' } }" class="mp-link">{{ goal.apps.length - goal.shown.length }} more</RouterLink></p></header>
            <ul class="store-tiles store-tiles--two">
              <li v-for="{ app } in goal.shown" :key="app.id"><PartnerAppTile :app="app" density="compact" :installed="app.id in market.installs" :to="pageOf(app)" /></li>
            </ul>
          </section>
        </div>
      </div>

      <div class="store-all"><v-btn variant="outlined" :active="false" :to="{ query: { show: 'all' } }">See all {{ total }} apps in one list</v-btn></div>

      <section class="store-agency" aria-labelledby="store-agency">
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
        <span class="store-says"><span aria-hidden="true">{{ says }}</span><RouterLink :to="{ name: 'PartnerAppStore' }" class="mp-link">Back to the start</RouterLink></span>
        <v-select v-if="shown.length > 1 && !closest.length" :model-value="query.sort" :items="APP_SORTS" aria-label="Sort apps" class="pm-sort" hide-details @update:model-value="(sort: AppSort) => ask({ sort })" />
      </div>

      <ul v-if="shown.length" class="store-tiles">
        <li v-for="{ app, company } in shown" :key="app.id"><PartnerAppTile :app="app" :maker="company.name" :heading-level="2" :density="shown.length > 3 ? 'compact' : 'default'" :installed="app.id in market.installs" :to="pageOf(app)" /></li>
      </ul>
      <template v-else>
        <v-card flat border rounded="lg">
          <MpEmptyState icon="search" title="No app fits that" description="Try fewer words, another category, or all plans." :action-label="narrowed ? 'Show all apps' : undefined" @action="router.replace({ query: { show: 'all' } })" />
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

.store {
  gap: var(--mp-space-32);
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

.store-most {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-primary);
  color: var(--on-surface);
}

.store-most__words {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: var(--mp-space-16);
  padding: var(--mp-space-32) var(--mp-space-40);

  p {
    margin: 0;
  }
}

.store-most__why {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.store-most__name {
  display: flex;
  align-items: center;
  gap: var(--mp-space-14);

  h2 {
    margin: 0;
    font-size: var(--mp-fontSize-24);
    font-weight: var(--mp-fontWeight-semibold);
    letter-spacing: var(--mp-letterSpacing-tight);
    line-height: 1.25;
  }
}

.store-most__line {
  font-size: var(--mp-fontSize-16);
  text-wrap: pretty;
}

.store-most blockquote {
  margin: 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-14);
  text-wrap: pretty;

  cite {
    display: block;
    margin-top: var(--mp-space-4);
    font-size: var(--mp-fontSize-13);
    font-style: normal;
  }
}

.store-most__do {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-12) var(--mp-space-16);
  margin-top: var(--mp-space-4);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.store-most__picture {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  /* What is cut off is the photo, not the app's screen at its right. */
  object-position: 100% 50%;
}

.store-goals {
  display: grid;
  gap: var(--mp-space-48);
  margin-top: var(--mp-space-16);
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
  margin-top: var(--mp-space-32);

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

  .store-most,
  .store-pair,
  .store-agency {
    grid-template-columns: minmax(0, 1fr);
  }

  .store-most__picture {
    order: -1;
  }

  .store-most__words {
    padding: var(--mp-space-24);
  }

  .store-agency {
    gap: var(--mp-space-20);
  }
}

@media (max-width: $mp-layout-breakpointCompact) {
  .store-tiles,
  .store-find {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
