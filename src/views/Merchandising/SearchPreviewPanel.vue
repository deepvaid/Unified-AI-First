<script setup lang="ts">
// Search preview's product panel: where the product ranks for the query and why, its clicks and
// purchases, which searchable fields the query was found in, the rules that placed it and the
// scores behind its rank. A pinned product has no scores to show: its pin bypasses them. A row with
// no final score comes from a store whose order is its storefront search's own
// (src/merchandising/searchPreview.ts): the panel says so in the total's place.
import { computed } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpListRow from '@/components/MpListRow.vue'
import { useMerchLinks } from '@/composables/useMerchLinks'
import { reasonFor, type RankedProduct, type Strength } from '@/merchandising/searchPreview'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{
  /** The product that was opened; kept while the panel closes. */
  row: RankedProduct | null
  /** The query as searched; none reads "Empty query". */
  query: string
}>()

const links = useMerchLinks()

const asked = computed(() => (props.query ? `“${props.query}”` : 'Empty query'))
const count = (n: number) => n.toLocaleString('en-US')

const WEIGHT_COLOR: Record<Strength, string | undefined> = { Strong: 'success', Medium: 'warning', Low: undefined }

const scores = computed(() => {
  const row = props.row
  if (!row) return []
  return [
    { label: 'Search score', value: row.searchScore, hint: "Shows the product's relevance to the shopper's search. This score contributes to the total score used to determine the final product ranking." },
    { label: 'Popularity score', value: row.popularityScore, hint: 'Popularity score of a product, based on user interactions such as clicks and purchases.' },
    { label: 'Query popularity score', value: row.queryPopularityScore, hint: 'Popularity score of a product for the entered search query, based on user interactions like clicks and purchases.' },
    ...(row.finalScore === undefined ? [] : [{ label: 'Final score', value: row.finalScore, hint: 'The final score represents the total of all individual scoring components.' }]),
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
        <h3 class="mp-section-title">Performance metrics</h3>
        <div class="panel-pair">
          <v-card flat border rounded="lg" class="mp-card-inset mp-card-inset--compact">
            <div class="d-flex align-center flex-wrap ga-2 text-body-2 font-weight-medium mb-3">
              For search query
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
          <h3 class="mp-section-title">Query match breakdown</h3>
          <v-tooltip text="Results are returned based on searchable fields and their assigned weights. Items matching more criteria or higher-weighted fields appear higher in the results." location="top" max-width="320">
            <template #activator="{ props: on }">
              <v-btn v-bind="on" icon="info" variant="text" size="small" class="text-medium-emphasis" aria-label="About query match breakdown" />
            </template>
          </v-tooltip>
        </div>
        <v-card flat border rounded="lg">
          <v-table density="comfortable">
            <thead>
              <tr>
                <th class="text-caption font-weight-bold">Field</th>
                <th class="text-caption font-weight-bold">Matched</th>
                <th class="text-caption font-weight-bold text-end">Weight</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="field in row.fields" :key="field.field">
                <td class="text-body-2 font-weight-medium">{{ field.field }}</td>
                <td class="text-body-2">
                  <span v-if="field.matched" class="d-inline-flex align-center ga-1"><v-icon size="16" color="success">circle-check</v-icon>Matched</span>
                  <span v-else class="text-medium-emphasis">Not matched</span>
                </td>
                <td class="text-end"><v-chip size="small" variant="tonal" :color="WEIGHT_COLOR[field.weight]">{{ field.weight }}</v-chip></td>
              </tr>
            </tbody>
          </v-table>
        </v-card>
        <div v-if="row.synonym" class="d-flex align-center justify-space-between ga-2 text-body-2">
          <span class="text-medium-emphasis">Synonym used</span>
          <span class="d-inline-flex align-center ga-2">
            <v-chip size="small" variant="tonal">{{ query }}</v-chip>
            <v-icon size="14" aria-hidden="true">arrow-right</v-icon><span class="d-sr-only">is read as</span>
            <v-chip size="small" variant="tonal">{{ row.synonym }}</v-chip>
          </span>
        </div>
      </section>

      <section class="panel-section">
        <div class="d-flex align-center ga-1">
          <h3 class="mp-section-title">Applied rules</h3>
          <v-tooltip text="Shows the rules applied to the product. This includes pinning rules and merchandising rules." location="top" max-width="320">
            <template #activator="{ props: on }">
              <v-btn v-bind="on" icon="info" variant="text" size="small" class="text-medium-emphasis" aria-label="About applied rules" />
            </template>
          </v-tooltip>
        </div>
        <MpListRow v-if="row.pinnedTo" variant="boxed" eyebrow="Pinning rule" :title="`Pinned to position ${row.pinnedTo}`">
          <template #lead><v-icon size="18" class="text-medium-emphasis">pin</v-icon></template>
        </MpListRow>
        <MpListRow
          v-for="rule in row.rules"
          :key="rule.id"
          variant="boxed"
          eyebrow="Merchandising rule"
          :title="rule.name"
          :subtitle="`Query: ${asked} · Rule type: ${rule.type} · Boosted by: ${rule.by}`"
        >
          <template #lead><v-icon size="18" class="text-medium-emphasis">sliders-horizontal</v-icon></template>
        </MpListRow>
        <!-- No final score: the order is the shop's own search, which reads pins but no merchandising rules yet. -->
        <p v-if="!row.pinnedTo && row.finalScore === undefined" class="text-body-2 text-medium-emphasis mb-0">
          No pin places this product. To pin it for a search, go to
          <router-link class="mp-link" :to="links.to('MerchandisingChannelSearchDefaults')">Default merchandising</router-link>.
          This store's shop doesn't use merchandising rules yet.
        </p>
        <p v-else-if="!row.pinnedTo && !row.rules.length" class="text-body-2 text-medium-emphasis mb-0">
          No rules applied. To apply rules to this product, go to
          <router-link class="mp-link" :to="links.to('MerchandisingChannelSearchDefaults')">Default merchandising</router-link>.
        </p>
      </section>

      <section class="panel-section">
        <div class="d-flex align-center ga-1">
          <h3 class="mp-section-title">Advanced scoring details</h3>
          <v-tooltip text="Shows the scoring details used to calculate the product’s final ranking." location="top" max-width="320">
            <template #activator="{ props: on }">
              <v-btn v-bind="on" icon="info" variant="text" size="small" class="text-medium-emphasis" aria-label="About advanced scoring details" />
            </template>
          </v-tooltip>
        </div>
        <MpAlert v-if="row.pinnedTo" tone="info" live="off">Algorithmic factors are bypassed due to manual pinning.</MpAlert>
        <template v-else>
          <dl class="mp-label-value mp-label-value--inline panel-scores">
            <div v-for="score in scores" :key="score.label">
              <dt class="d-flex align-center ga-1">
                {{ score.label }}
                <v-tooltip :text="score.hint" location="top" max-width="320">
                  <template #activator="{ props: on }">
                    <v-btn v-bind="on" icon="info" variant="text" size="small" class="text-medium-emphasis" :aria-label="`About ${score.label.toLowerCase()}`" />
                  </template>
                </v-tooltip>
              </dt>
              <dd class="text-end">{{ score.value }}</dd>
            </div>
          </dl>
          <p v-if="row.finalScore === undefined" class="text-caption text-medium-emphasis mb-0">
            This store's results are in its storefront search's own order: the highest search score first, and popularity settles a tie.
          </p>
        </template>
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

/* A label with its info button is as tall as the button: the rows sit on their centres, close together. */
.panel-scores {
  align-items: center;
  row-gap: var(--mp-space-4);
}
</style>
