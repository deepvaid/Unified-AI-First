<script setup lang="ts">
// The agency directory: every approved agency, found by a search and by what it does, for whom and where. What is
// chosen is in the address, so Back returns to the same list and a link can be shared.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterButton from '@/components/MpFilterButton.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import PartnerRating from '@/components/partners/PartnerRating.vue'
import PartnerTierChip from '@/components/partners/PartnerTierChip.vue'
import DirectoryFilters from './DirectoryFilters.vue'
import { setPageTitle } from '@/composables/usePageTitle'
import type { AgencyQuery, AgencySort, DirectoryFilter } from '@/partners/directory'
import { AGENCY_SORTS, DIRECTORY_FILTERS, TIER_NOTE, agencySorts, findAgencies, fitsNeeds, listedAgencies, needsIn, noChoice } from '@/partners/directory'
import { pictureSrc } from '@/partners/appArt'
import { ratingOf, slugOf } from '@/partners/model'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { formatCurrency } from '@/utils/formatCurrency'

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
function ask(patch: Partial<AgencyQuery>) {
  const next = { ...query.value, ...patch }
  const chosen = Object.fromEntries(Object.entries(next.chosen).filter(([, values]) => values.length))
  void router.replace({ query: { ...(next.text && { q: next.text }), ...chosen, ...(next.sort !== 'recommended' && { sort: next.sort }) } })
}
const choose = (filter: DirectoryFilter, values: string[]) => ask({ chosen: { ...query.value.chosen, [filter]: values } })
const text = ref<string | null>(query.value.text)
watch(text, (typed) => { if ((typed ?? '') !== query.value.text) ask({ text: typed ?? '' }) })
watch(() => query.value.text, (words) => { if (words !== (text.value ?? '')) text.value = words })

const found = computed(() => findAgencies(network.agencies, query.value))
const rows = computed(() => found.value.map((agency) => ({ agency })))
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

      <div class="directory__list">
        <div class="pm-found">
          <span role="status">{{ found.length === total ? `${total} agencies` : `${found.length} of ${total} agencies` }}</span>
          <div class="d-flex align-center gap-2">
            <div class="directory__open"><MpFilterButton :count="chips.length" @click="filtersOpen = true" /></div>
            <v-select :model-value="query.sort" :items="agencySorts(query.text)" aria-label="Sort agencies" class="pm-sort" hide-details @update:model-value="(sort: AgencySort) => ask({ sort })" />
          </div>
        </div>
        <div v-if="chips.length" class="d-flex flex-wrap align-center gap-2">
          <v-chip v-for="chip in chips" :key="`${chip.id}-${chip.value}`" size="small" closable :close-label="`Remove ${chip.value}`" @click:close="choose(chip.id, query.chosen[chip.id].filter((value) => value !== chip.value))">{{ chip.value }}</v-chip>
          <v-btn variant="text" size="small" class="text-none" @click="ask({ chosen: noChoice() })">Clear all</v-btn>
        </div>

        <ul v-if="found.length" class="directory__agencies">
          <li v-for="{ agency, agency: { company, fields, profile } } in rows" :key="company.id">
            <v-card flat border rounded="lg" class="agency-row" :to="{ name: 'PartnerAgency', params: { slug: slugOf(company.name) } }">
              <PartnerMark :look="company.look" :src="fields.logo || undefined" size="lg" />
              <div class="agency-row__body">
                <div class="agency-row__head">
                  <h2 class="agency-row__name">{{ company.name }}</h2>
                  <v-tooltip :text="TIER_NOTE" location="bottom">
                    <template #activator="{ props }"><PartnerTierChip v-bind="props" :tier="company.tier" /></template>
                  </v-tooltip>
                </div>
                <p class="mt-1 mb-0">{{ fields.summary }}</p>
                <div class="agency-row__facts">
                  <PartnerRating v-if="ratingOf(profile.reviews)" :average="ratingOf(profile.reviews)!.average" :count="ratingOf(profile.reviews)!.count" />
                  <span v-else>No reviews yet</span>
                  <span v-if="fields.projectsFrom" class="agency-row__price">Projects from {{ formatCurrency(fields.projectsFrom) }}</span>
                  <span>{{ fields.countries.join(', ') }}</span>
                </div>
                <div v-if="fitsNeeds(agency, query.text).length" class="d-flex flex-wrap gap-2 mt-3" role="group" :aria-label="`Why ${company.name} fits`">
                  <v-chip v-for="need in fitsNeeds(agency, query.text)" :key="need" size="small" variant="tonal" color="success" prepend-icon="check">{{ need }}</v-chip>
                </div>
                <div v-else class="d-flex flex-wrap gap-2 mt-3">
                  <v-chip v-for="service in fields.services.slice(0, 4)" :key="service" size="small" variant="tonal">{{ service }}</v-chip>
                  <span v-if="fields.services.length > 4" class="agency-row__more">and {{ fields.services.length - 4 }} more</span>
                </div>
              </div>
              <div v-if="fields.work.length" class="agency-row__work">
                <img v-for="one in fields.work.slice(0, 2)" :key="one.store" :src="pictureSrc(one.picture, one.hue)" :alt="`${one.store}, a store it built`" loading="lazy">
              </div>
            </v-card>
          </li>
        </ul>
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

.agency-row {
  display: flex;
  gap: var(--mp-space-20);
  padding: var(--mp-component-card-padding);
  font-size: var(--mp-fontSize-14);
}

.directory__needs {
  margin: 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.agency-row__price {
  color: var(--on-surface);
  font-weight: var(--mp-fontWeight-medium);
}

.agency-row__work {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--mp-space-8);
}

.agency-row__work img {
  width: 148px;
  border-radius: var(--mp-radius-10);
  aspect-ratio: 16 / 10;
  object-fit: cover;
}

/* Beside the words while there is room for them. */
@media (max-width: 1100px) {
  .agency-row__work {
    display: none;
  }
}

.agency-row__body {
  flex: 1 1 auto;
  min-width: 0;
}

.agency-row__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-4) var(--mp-space-10);
}

.agency-row__name {
  margin: 0;
  font-size: var(--mp-fontSize-18);
  font-weight: var(--mp-fontWeight-semibold);
}

.agency-row__facts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-4) var(--mp-space-20);
  margin-top: var(--mp-space-8);
}

.agency-row__facts,
.agency-row__more {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.agency-row__more {
  line-height: var(--mp-component-chip-height-md);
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

@media (max-width: 600px) {
  .agency-row {
    flex-direction: column;
    gap: var(--mp-space-12);
  }
}
</style>
