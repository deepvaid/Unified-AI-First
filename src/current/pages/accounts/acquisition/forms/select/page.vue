<script setup lang="ts">
// Form Selection — live /accounts/:accountId/acquisition/forms/select (docs/current-app/specs/acquisition-form-select.md).
// The older layout: a two-level breadcrumb, the title and its line, seven template cards in two columns
// and Cancel. Live's cards show template art; here each card holds a design-system placeholder.
import { useRoute } from 'vue-router'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/acquisition/forms`)
// A card starts a form on live; the form builder is not rebuilt, so it lands on "Not rebuilt yet".
const builderPath = cur(`/accounts/${accountId}/acquisition/forms/new`)

const cards: { title: string; chips: string[] }[] = [
  { title: 'Create from scratch', chips: [] },
  { title: 'First order discount', chips: ['Popup', 'Center'] },
  { title: 'Neutral modern', chips: ['Popup', 'Center'] },
  { title: 'Looking for something?', chips: ['Popup', 'Center'] },
  { title: 'Be the first to know', chips: ['Embedded'] },
  { title: 'Join the club', chips: ['Embedded'] },
  { title: 'Welcome coupon', chips: ['Embedded'] },
]
</script>

<template>
  <CurPage
    title="Form Selection"
    subtitle="Select your creation experience."
    :breadcrumb="[{ title: 'My Acquisition Forms', to: listPath }, { title: 'Form Selection' }]"
  >
    <div class="cur-form-select">
      <v-card
        v-for="card in cards"
        :key="card.title"
        flat
        border
        rounded="lg"
        :to="builderPath"
        :aria-label="card.title"
        class="cur-form-select__card"
      >
        <v-skeleton-loader type="image" boilerplate aria-hidden="true" />
        <div class="mp-card-inset d-flex flex-column align-center ga-2 text-center">
          <h2 class="text-subtitle-1 font-weight-bold">{{ card.title }}</h2>
          <div v-if="card.chips.length" class="d-flex ga-2">
            <v-chip v-for="chip in card.chips" :key="chip" variant="outlined" size="small">{{ chip }}</v-chip>
          </div>
        </div>
      </v-card>
    </div>

    <div>
      <v-btn variant="outlined" :to="listPath">Cancel</v-btn>
    </div>
  </CurPage>
</template>

<style scoped>
.cur-form-select {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-16);
}

/* Live centres the odd last card on a row of its own. */
.cur-form-select > :last-child:nth-child(odd) {
  grid-column: 1 / -1;
  justify-self: center;
  width: calc(50% - var(--mp-space-8));
}
</style>
