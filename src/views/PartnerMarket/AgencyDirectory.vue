<script setup lang="ts">
// The agency directory: every approved agency, found by a search and by what it does, for whom and where. The list says
// who comes first and why. What is chosen, and the page, are in the address, so Back returns to the same list and a link
// can be shared.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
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
const { xs } = useDisplay()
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
/** Asks for something else, from the first page on. */
async function ask(patch: Partial<AgencyQuery>) {
  const next = { ...query.value, ...patch }
  const chosen = Object.fromEntries(Object.entries(next.chosen).filter(([, values]) => values.length))
  await router.replace({ query: { ...(next.text && { q: next.text }), ...chosen, ...(next.sort !== 'recommended' && { sort: next.sort }) } })
}
const choose = (filter: DirectoryFilter, values: string[]) => ask({ chosen: { ...query.value.chosen, [filter]: values } })
const text = ref<string | null>(query.value.text)
watch(text, (typed) => { if ((typed ?? '') !== query.value.text) void ask({ text: typed ?? '' }) })
watch(() => query.value.text, (words) => { if (words !== (text.value ?? '')) text.value = words })

const found = computed(() => findAgencies(network.agencies, query.value))
const pages = computed(() => Math.ceil(found.value.length / AGENCIES_A_PAGE))
const page = computed(() => Math.max(1, Math.min(pages.value, Math.trunc(Number(route.query.page)) || 1)))
const groups = computed(() => agencyPage(found.value, query.value, page.value))
/** On a phone only the first ones on the page have a picture. */
const first = computed(() => groups.value[0]?.agencies)
const list = ref<HTMLElement | null>(null)
const line = ref<HTMLElement | null>(null)
/** Another page of the same: a step of its own for Back. The keyboard goes to the top of it too. */
async function turn(to: number) {
  await router.push({ query: { ...route.query, page: to > 1 ? String(to) : undefined } })
  list.value?.scrollIntoView()
  line.value?.focus({ preventScroll: true })
}
const needs = computed(() => needsIn(query.value.text).map((need) => need.value))
const total = computed(() => listedAgencies(network.agencies).length)
/** What is chosen, one chip each. */
const chips = computed(() => DIRECTORY_FILTERS.flatMap(({ id }) => query.value.chosen[id].map((value) => ({ id, value }))))
const filtersOpen = ref(false)
/** Words that found nobody, with no filter on: there is nothing to narrow, only something else to ask. */
const nobody = computed(() => !found.value.length && !chips.value.length)
const OFTEN_ASKED = ['Theme design', 'Moving from another platform', 'Email and SMS marketing', 'Ongoing support']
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

    <div class="directory" :class="{ 'directory--nobody': nobody }">
      <a v-if="!nobody" href="#agencies" class="directory__skip mp-link" @click.prevent="line?.focus()">Skip the filters</a>
      <aside v-if="!nobody" class="directory__filters" aria-label="Filters">
        <DirectoryFilters :all="network.agencies" :query="query" @choose="choose" />
      </aside>

      <div ref="list" class="directory__list">
        <div class="pm-found">
          <div>
            <div id="agencies" ref="line" role="status" tabindex="-1" class="directory__line">{{ found.length === total ? `${total} agencies` : `${found.length} of ${total} agencies` }}{{ pages > 1 ? `, page ${page} of ${pages}` : '' }}</div>
            <div v-if="found.length > 1" class="directory__muted">{{ orderNote(query) }}</div>
          </div>
          <div v-if="!nobody" class="d-flex align-center gap-2">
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
            <h2 v-if="tier" class="mp-section-title directory__tier">Tier: {{ tier.name }}<span class="directory__muted">{{ tier.count }}<span class="d-sr-only"> {{ tier.count === 1 ? 'agency' : 'agencies' }}</span></span></h2>
            <ul class="directory__agencies">
              <li v-for="(agency, index) in agencies" :key="agency.company.id"><AgencyRow :agency="agency" :text="query.text" :under-tier="!!tier" :density="first === agencies && index < 3 ? 'default' : 'compact'" /></li>
            </ul>
          </section>
          <v-pagination v-if="pages > 1" :model-value="page" :length="pages" density="comfortable" :total-visible="xs ? 3 : 5" aria-label="Pages of agencies" @update:model-value="turn" />
        </template>
        <section v-else-if="nobody" class="directory__nobody">
          <h2 class="pm-title">No agency found for “{{ query.text }}”</h2>
          <p>Ask for a service instead, or for a country or an industry.</p>
          <div class="d-flex flex-wrap gap-2">
            <v-btn v-for="service in OFTEN_ASKED" :key="service" variant="outlined" @click="ask({ text: service })">{{ service }}</v-btn>
            <v-btn variant="text" @click="router.replace({ query: {} })">Show all agencies</v-btn>
          </div>
        </section>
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
  position: relative;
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
}

/* They stay beside the list, and scroll by themselves when more of them are open than the window is high. */
.directory__filters {
  position: sticky;
  top: var(--mp-space-80);
  max-height: calc(100vh - var(--mp-space-80) - var(--mp-space-16));
  margin-inline: calc(-1 * var(--mp-space-4));
  padding-inline: var(--mp-space-4);
  overflow-y: auto;
}

.directory--nobody {
  grid-template-columns: minmax(0, 1fr);
}

.directory__nobody {
  p {
    margin: 0 0 var(--mp-space-20);
    color: var(--on-surface-muted);
    font-size: var(--mp-fontSize-16);
  }

  .pm-title {
    margin-bottom: var(--mp-space-4);
  }
}

.directory__open {
  display: none;
}

/* On screen only when the keyboard is on it. */
.directory__skip {
  position: absolute;
  z-index: 1;
  border-radius: var(--mp-radius-8);
  padding: var(--mp-space-8) var(--mp-space-12);
  background: var(--surface-primary);
  color: var(--accent-default);
  font-size: var(--mp-fontSize-14);
}

.directory__skip:not(:focus) {
  clip-path: inset(50%);
}

.directory__line {
  width: fit-content;
  border-radius: var(--mp-radius-4);
}

.directory__line:focus {
  outline: none;
}

.directory__line:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.directory__agencies {
  display: grid;
  gap: var(--mp-space-32);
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
  gap: var(--mp-space-8);
}

.directory__group + .directory__group {
  margin-top: var(--mp-space-24);
}

/* Under the bar while its agencies are in view: their cards do not repeat the tier. */
.directory__tier {
  position: sticky;
  inset-block-start: var(--mp-space-64);
  z-index: var(--mp-zIndex-stickyHeader);
  display: flex;
  align-items: baseline;
  gap: var(--mp-space-8);
  padding-block: var(--mp-space-8);
  background: var(--mp-canvas-bed);
  font-size: var(--mp-fontSize-20);
  letter-spacing: var(--mp-letterSpacing-snug);
}

.directory__tier .directory__muted {
  font-weight: var(--mp-fontWeight-regular);
}

/* No room beside the list: the filters open from their button. */
@media (max-width: $mp-layout-breakpointSplit - 1px) {
  .directory {
    grid-template-columns: minmax(0, 1fr);
  }

  .directory__filters,
  .directory__skip {
    display: none;
  }

  .directory__open {
    display: block;
  }
}

</style>
