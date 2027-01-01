<script setup lang="ts">
// The agency directory: every approved agency, found by a search and by what it does, for whom and where. The list says
// who comes first and why. What is chosen, and the page, are in the address, so Back returns to the same list and a link
// can be shared.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterButton from '@/components/MpFilterButton.vue'
import AgencyRow from './AgencyRow.vue'
import DirectoryFilters from './DirectoryFilters.vue'
import { setPageTitle } from '@/composables/usePageTitle'
import type { AgencyQuery, AgencySort, DirectoryFilter } from '@/partners/directory'
import { AGENCIES_A_PAGE, AGENCY_SORTS, DIRECTORY_FILTERS, agencyPage, agencySorts, findAgencies, listedAgencies, needsIn, noChoice, orderNote } from '@/partners/directory'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'

const route = useRoute()
const router = useRouter()
const network = usePartnerNetwork()
setPageTitle('Find an agency')

const query = computed((): AgencyQuery => {
  const chosen = noChoice()
  for (const { id } of DIRECTORY_FILTERS) {
    const asked = route.query[id]
    chosen[id] = (Array.isArray(asked) ? asked : [asked]).filter((value): value is string => !!value)
  }
  const { q, sort } = route.query
  return { text: typeof q === 'string' ? q : '', chosen, sort: AGENCY_SORTS.find((one) => one.value === sort)?.value ?? 'recommended' }
})
/** Asks for something else, from the first page, or for another `page` of the same. */
async function ask(patch: Partial<AgencyQuery>, page = 1) {
  const next = { ...query.value, ...patch }
  const chosen = Object.fromEntries(Object.entries(next.chosen).filter(([, values]) => values.length))
  await router.replace({ query: { ...(next.text && { q: next.text }), ...chosen, ...(next.sort !== 'recommended' && { sort: next.sort }), ...(page > 1 && { page: String(page) }) } })
}
const choose = (filter: DirectoryFilter, values: string[]) => ask({ chosen: { ...query.value.chosen, [filter]: values } })
const text = ref<string | null>(query.value.text)
watch(text, (typed) => { if ((typed ?? '') !== query.value.text) void ask({ text: typed ?? '' }) })
watch(() => query.value.text, (words) => { if (words !== (text.value ?? '')) text.value = words })

const found = computed(() => findAgencies(network.agencies, query.value))
const pages = computed(() => Math.ceil(found.value.length / AGENCIES_A_PAGE))
const page = computed(() => Math.max(1, Math.min(pages.value, Math.trunc(Number(route.query.page)) || 1)))
const groups = computed(() => agencyPage(found.value, query.value, page.value))
const list = ref<HTMLElement | null>(null)
async function turn(to: number) {
  await ask({}, to)
  list.value?.scrollIntoView()
}
const needs = computed(() => needsIn(query.value.text).map((need) => need.value))
const total = computed(() => listedAgencies(network.agencies).length)
/** What is chosen, one chip each. */
const chips = computed(() => DIRECTORY_FILTERS.flatMap(({ id }) => query.value.chosen[id].map((value) => ({ id, value }))))
const filtersOpen = ref(false)
</script>

<template>
  <div class="pm-page">
    <header class="pm-head">
      <h1 class="mp-display-sm">Find an agency</h1>
      <p class="pm-head__line">People who build, move and look after Maropost stores.</p>
      <v-text-field v-model="text" class="pm-search" aria-label="Search agencies" placeholder="A redesign for a fashion shop in Canada" prepend-inner-icon="search" clearable hide-details />
      <p v-if="needs.length" class="directory__needs" role="status">Looking for {{ needs.join(', ') }}</p>
      <p v-else class="directory__needs">Say what you need in your own words, or type a name.</p>
    </header>

    <div class="directory">
      <aside class="directory__filters" aria-label="Filters">
        <DirectoryFilters :all="network.agencies" :query="query" @choose="choose" />
      </aside>

      <div ref="list" class="directory__list">
        <div class="pm-found">
          <div>
            <div role="status">{{ found.length === total ? `${total} agencies` : `${found.length} of ${total} agencies` }}</div>
            <div v-if="found.length > 1" class="directory__muted">{{ orderNote(query) }}</div>
          </div>
          <div class="d-flex align-center gap-2">
            <div class="directory__open"><MpFilterButton :count="chips.length" @click="filtersOpen = true" /></div>
            <v-select :model-value="query.sort" :items="agencySorts(query.text)" aria-label="Sort agencies" class="pm-sort" hide-details @update:model-value="(sort: AgencySort) => ask({ sort })" />
          </div>
        </div>
        <div v-if="chips.length" class="d-flex flex-wrap align-center gap-2">
          <v-chip v-for="chip in chips" :key="`${chip.id}-${chip.value}`" size="small" closable :close-label="`Remove ${chip.value}`" @click:close="choose(chip.id, query.chosen[chip.id].filter((value) => value !== chip.value))">{{ chip.value }}</v-chip>
          <v-btn variant="text" size="small" class="text-none" @click="ask({ chosen: noChoice() })">Clear all</v-btn>
        </div>

        <template v-if="found.length">
          <section v-for="{ tier, agencies } in groups" :key="tier?.name ?? ''" class="directory__group">
            <h2 v-if="tier" class="directory__tier">{{ tier.name }} partners<span class="directory__muted">{{ tier.count }}<span class="d-sr-only"> {{ tier.count === 1 ? 'agency' : 'agencies' }}</span></span></h2>
            <ul class="directory__agencies">
              <li v-for="agency in agencies" :key="agency.company.id"><AgencyRow :agency="agency" :text="query.text" :under-tier="!!tier" /></li>
            </ul>
          </section>
          <v-pagination v-if="pages > 1" :model-value="page" :length="pages" density="comfortable" total-visible="5" aria-label="Pages of agencies" @update:model-value="turn" />
        </template>
        <v-card v-else flat border rounded="lg">
          <MpEmptyState icon="search" title="No agency fits all of that" description="Take away a filter, or use fewer words." action-label="Show all agencies" @action="router.replace({ query: {} })" />
        </v-card>
      </div>
    </div>

    <MpDrawerWrapper v-model="filtersOpen" stays-on-route title="Filters" size="sm">
      <DirectoryFilters :all="network.agencies" :query="query" @choose="choose" />
      <template #footer>
        <v-btn v-if="chips.length" variant="text" class="text-none" @click="ask({ chosen: noChoice() })">Clear all</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="filtersOpen = false">Show {{ found.length }} {{ found.length === 1 ? 'agency' : 'agencies' }}</v-btn>
      </template>
    </MpDrawerWrapper>
  </div>
</template>

<style scoped lang="scss">
@use '../../design-tokens/generated/variables' as *;
@use './market';

.directory {
  display: grid;
  grid-template-columns: var(--mp-layout-sectionRailWidth) minmax(0, 1fr);
  align-items: start;
  gap: var(--mp-space-40);
}

.directory__list {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
  min-width: 0;
  /* Turned to another page, it stops under the bar. */
  scroll-margin-top: calc(var(--mp-space-64) + var(--mp-space-16));
}

.directory__open {
  display: none;
}

.directory__agencies {
  display: grid;
  gap: var(--mp-component-card-gap);
  margin: 0;
  padding: 0;
  list-style: none;
}

.directory__needs,
.directory__muted {
  margin: 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.directory__group {
  display: grid;
  gap: var(--mp-space-12);
}

.directory__group + .directory__group {
  margin-top: var(--mp-space-16);
}

.directory__tier {
  display: flex;
  align-items: baseline;
  gap: var(--mp-space-8);
  margin: var(--mp-space-8) 0 0;
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-semibold);
}

.directory__tier .directory__muted {
  font-weight: var(--mp-fontWeight-regular);
}

/* No room beside the list: the filters open from their button. */
@media (max-width: $mp-layout-breakpointSplit - 1px) {
  .directory {
    grid-template-columns: minmax(0, 1fr);
  }

  .directory__filters {
    display: none;
  }

  .directory__open {
    display: block;
  }
}

</style>
