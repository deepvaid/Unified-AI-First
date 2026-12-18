<script setup lang="ts">
// Fulfillment Agent — live /commerce/:accountId/settings/fulfillment-agent
// (docs/current-app/specs/settings-fulfillment-agent.md). Settings › Store Setup. Read-only: three
// rules top to bottom, joined by a line with a chevron between them, and only a Cancel button.
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)

// Live's wording, the first rule without a final full stop and "Closest" capitalised.
const RULES = [
  { title: 'Fulfill Maximum Items', text: 'The system checks if any location can fulfill the entire order from a single location' },
  { title: 'Minimize Split Fulfillment', text: 'The system checks if any location can fulfill the entire order to reduce split shipments.' },
  { title: 'Ship from the Closest distance', text: 'The system will pick the location closest to the delivery address.' },
]
</script>

<template>
  <CurPage
    title="Fulfillment Agent"
    eyebrow="Settings · Fulfillment Agent"
    subtitle="Fulfillment logic runs from top to bottom and determines which locations are best to fulfill an order"
    :back-to="cur(`/accounts/${accountId}/settings`)"
  >
    <ol class="cur-agent">
      <li v-for="(rule, index) in RULES" :key="rule.title" class="cur-agent__step">
        <div v-if="index > 0" class="cur-agent__joint" aria-hidden="true">
          <v-divider vertical length="24" class="cur-agent__line border-opacity-100" />
          <v-icon icon="circle-chevron-down" />
          <v-divider vertical length="24" class="cur-agent__line border-opacity-100" />
        </div>
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader :title="rule.title" />
          <MpAlert tone="info" live="off" :icon="false" class="cur-agent__note">{{ rule.text }}</MpAlert>
        </v-card>
      </li>
    </ol>
    <div>
      <v-btn variant="outlined" :to="cur(`/accounts/${accountId}/settings`)">Cancel</v-btn>
    </div>
  </CurPage>
</template>

<style scoped>
.cur-agent {
  list-style: none;
  padding: 0;
  margin: 0;
}

/* The joint sits under the cards' left inset, as live's line and chevron do. */
.cur-agent__joint {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: var(--mp-space-24);
  margin-inline-start: var(--mp-component-card-padding);
}

/* Vuetify grows and stretches a vertical divider to fill a flex row; in this column it keeps its
   length and centres under the chevron. */
.cur-agent__line {
  flex: none;
  align-self: center;
  margin-inline: 0;
}

/* Live's note is a bar under the title, not the card's full width. */
.cur-agent__note {
  max-width: var(--mp-layout-formMaxWidth);
}
</style>
