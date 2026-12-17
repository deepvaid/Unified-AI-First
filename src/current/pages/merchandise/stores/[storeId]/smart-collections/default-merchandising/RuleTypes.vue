<script setup lang="ts">
// New Merchandising Rule — live …/default-merchandising/create under Smart Collections and under
// Search (docs/current-app/specs/merchandising-unified.md): choose a rule type. Promo cards are
// "Coming soon" live, so its card opens nothing.
import CurPage from '../../../../../../kit/CurPage.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import { useMerchPage, type RuleScope } from '../../../merch'

const props = withDefaults(defineProps<{
  /** What the rules apply to: collections, or search queries. */
  scope?: RuleScope
}>(), { scope: 'collections' })

const { trail, rulesAt, searchRulesAt } = useMerchPage()
const forSearch = props.scope === 'search'
const base = forSearch ? searchRulesAt : rulesAt
</script>

<template>
  <CurPage title="New Merchandising Rule" :breadcrumb="trail(forSearch ? 'Search' : 'Smart Collections', ['Default Merchandising', base], 'New Rule')">
    <template #actions><v-btn variant="outlined" :to="base">Back</v-btn></template>
    <v-row>
      <v-col cols="12" md="4">
        <MpOptionCard class="h-100" icon="pin" title="Add New Pinning Rule" description="Configure pinning rules to pin specific products in collections." :to="`${base}/pinning/create`" :heading-level="2" />
      </v-col>
      <v-col cols="12" md="4">
        <MpOptionCard class="h-100" icon="shopping-bag" title="Add New Merchandising Rule" description="Create rules to control product ranking, boost specific products, or apply business logic to search results." :to="`${base}/merch-rule/create`" :heading-level="2" />
      </v-col>
      <v-col cols="12" md="4">
        <!-- Live's third card is greyed out under a "Coming soon" chip. -->
        <v-card flat border rounded="lg" class="mp-card-inset h-100 d-flex flex-column ga-3" aria-disabled="true">
          <div class="d-flex align-center justify-space-between ga-2">
            <v-avatar rounded="lg" color="surface-variant" variant="tonal" size="40"><v-icon icon="tag" size="20" class="text-disabled" /></v-avatar>
            <v-chip size="small" color="success" variant="tonal">{{ forSearch ? 'Coming Soon' : 'Coming soon' }}</v-chip>
          </div>
          <h2 class="text-subtitle-1 font-weight-bold text-disabled">Add New Promo Card</h2>
          <p class="text-body-2 text-disabled">Create promotional messages within the product grid to highlight offers and drive users to key pages.</p>
        </v-card>
      </v-col>
    </v-row>
  </CurPage>
</template>
