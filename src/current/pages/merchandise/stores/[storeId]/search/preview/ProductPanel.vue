<script setup lang="ts">
// Search Preview's product panel (docs/current-app/specs/merchandising-unified.md › Search Preview):
// where the product ranks for the query and why, its clicks and purchases, which searchable fields
// the query was found in, the rules that placed it and the scores behind its rank. A pinned product
// has no scores to show: live says its pin bypasses them.
import { computed } from 'vue'
import CurTable from '../../../../../../kit/CurTable.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpListRow from '@/components/MpListRow.vue'
import InfoTip from '../../../InfoTip.vue'
import { reasonFor, type RankedProduct, type Strength } from './data'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{
  /** The product that was opened; kept while the panel closes. */
  row: RankedProduct | null
  /** The query as searched; none is live's "Empty query". */
  query: string
  /** Search › Default Merchandising, where a product's rules are made. */
  rulesTo: string
}>()

const asked = computed(() => (props.query ? `"${props.query}"` : 'Empty query'))
const count = (n: number) => n.toLocaleString('en-US')

const FIELD_HEADERS = [
  { title: 'Field', key: 'field', sortable: false },
  { title: 'Matched', key: 'matched', sortable: false },
  { title: 'Weight', key: 'weight', sortable: false, align: 'end' as const },
]
const WEIGHT_COLOR: Record<Strength, string | undefined> = { Strong: 'success', Medium: 'warning', Low: undefined }
const weightColor = (weight: Strength) => WEIGHT_COLOR[weight]

const scores = computed(() => {
  const row = props.row
  if (!row) return []
  return [
    { label: 'Search Score', value: row.searchScore, hint: "Shows the product's relevance to the shopper's search. This score contributes to the total score used to determine the final product ranking." },
    { label: 'Popularity Score', value: row.popularityScore, hint: 'Popularity score of a product, based on user interactions such as clicks and purchases.' },
    { label: 'Query Popularity Score', value: row.queryPopularityScore, hint: 'Popularity score of a product for the entered search query, based on user interactions like clicks and purchases.' },
    { label: 'Final Score', value: row.finalScore, hint: 'The final score represents the total of all individual scoring components' },
  ]
})
</script>

<template>
  <MpDrawerWrapper v-model="open" :title="row?.product.title ?? ''" :subtitle="row ? `ID: ${row.product.id}` : undefined" size="md">
    <template v-if="row">
      <MpAlert tone="info" live="off" :icon="false" :title="`Rank #${row.rank} for ${asked}`">
        This product appears at rank #{{ row.rank }} {{ reasonFor(row) }}
      </MpAlert>

      <section class="panel-section">
        <h3 class="mp-section-title">Performance Metrics</h3>
        <div class="panel-pair">
          <v-card flat border rounded="lg" class="mp-card-inset mp-card-inset--compact">
            <div class="d-flex align-center flex-wrap ga-2 text-body-2 font-weight-medium mb-3">
              For Search Query
              <v-chip v-if="query" size="small" variant="tonal">{{ query }}</v-chip>
            </div>
            <dl class="mp-label-value mp-label-value--inline">
              <div><dt>Product clicks</dt><dd>{{ count(row.clicks) }}</dd></div>
              <div><dt>Product purchases</dt><dd>{{ count(row.purchases) }}</dd></div>
            </dl>
          </v-card>
          <v-card flat border rounded="lg" class="mp-card-inset mp-card-inset--compact">
            <div class="text-body-2 font-weight-medium mb-3">Overall product</div>
            <dl class="mp-label-value mp-label-value--inline">
              <div><dt>Popularity</dt><dd>{{ row.popularityScore }}</dd></div>
            </dl>
          </v-card>
        </div>
      </section>

      <section class="panel-section">
        <div class="d-flex align-center ga-1">
          <h3 class="mp-section-title">Query Match Breakdown</h3>
          <InfoTip text="Results are returned based on searchable fields and their assigned weights. Items matching more criteria or higher-weighted fields appear higher in the results." about="Query Match Breakdown" />
        </div>
        <CurTable :headers="FIELD_HEADERS" :items="row.fields" item-value="field" hide-default-footer>
          <template #item.matched="{ item }">
            <span v-if="item.matched" class="d-inline-flex align-center ga-1"><v-icon size="16" color="success">circle-check</v-icon>Matched</span>
            <span v-else class="text-medium-emphasis">—</span>
          </template>
          <template #item.weight="{ item }">
            <v-chip size="small" variant="tonal" :color="weightColor(item.weight)">{{ item.weight }}</v-chip>
          </template>
        </CurTable>
        <div v-if="row.synonym" class="d-flex align-center justify-space-between ga-2 text-body-2">
          <span class="text-medium-emphasis">Synonym used</span>
          <span class="d-inline-flex align-center ga-2">
            <v-chip size="small" variant="tonal">{{ query }}</v-chip>
            <span aria-hidden="true">→</span><span class="d-sr-only">is read as</span>
            <v-chip size="small" variant="tonal">{{ row.synonym }}</v-chip>
          </span>
        </div>
      </section>

      <section class="panel-section">
        <div class="d-flex align-center ga-1">
          <h3 class="mp-section-title">Applied Rules</h3>
          <InfoTip text="Shows the rules applied to the product. This includes pinning rules and merchandising rules." about="Applied Rules" />
        </div>
        <MpListRow v-if="row.pinnedTo" variant="boxed" eyebrow="Pinning Rule" :title="`Pinned to Position ${row.pinnedTo}`">
          <template #lead><v-icon size="18" class="text-medium-emphasis">pin</v-icon></template>
        </MpListRow>
        <MpListRow
          v-for="rule in row.rules"
          :key="rule.id"
          variant="boxed"
          eyebrow="Merchandising Rule"
          :title="rule.name"
          :subtitle="`Query: ${asked} · Rule type: Promote (${rule.level}) · Boosted by: ${rule.by}`"
        >
          <template #lead><v-icon size="18" class="text-medium-emphasis">sliders-horizontal</v-icon></template>
        </MpListRow>
        <p v-if="!row.pinnedTo && !row.rules.length" class="text-body-2 text-medium-emphasis">
          No rules applied, if you would like to apply rules for this product, please go to
          <router-link class="mp-link" :to="rulesTo">Default Merchandising</router-link>
        </p>
      </section>

      <section class="panel-section">
        <div class="d-flex align-center ga-1">
          <h3 class="mp-section-title">Advanced Scoring Details</h3>
          <InfoTip text="Shows the scoring details used to calculate the product’s final ranking." about="Advanced Scoring Details" />
        </div>
        <MpAlert v-if="row.pinnedTo" tone="info" live="off">Algorithmic factors are bypassed due to manual pinning</MpAlert>
        <dl v-else class="mp-label-value mp-label-value--inline panel-scores">
          <div v-for="score in scores" :key="score.label">
            <dt class="d-flex align-center ga-1">{{ score.label }}<InfoTip :text="score.hint" :about="score.label" /></dt>
            <dd class="text-end">{{ score.value }}</dd>
          </div>
        </dl>
      </section>
    </template>
  </MpDrawerWrapper>
</template>

<style scoped>
.panel-section {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
}

.panel-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-12);
}

/* A label with its ⓘ is as tall as the button: the rows sit on their centres, close together. */
.panel-scores {
  align-items: center;
  row-gap: var(--mp-space-4);
}
</style>
