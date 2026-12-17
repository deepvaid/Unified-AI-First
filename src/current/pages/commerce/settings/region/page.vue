<script setup lang="ts">
// Region — live /commerce/:accountId/settings/region (docs/current-app/specs/settings-region.md).
// Three fields in one card and no Save or Cancel, as live. Currency and Countries options were not
// captured: the lists below are plausible samples.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const settingsPath = cur(`/accounts/${String(route.params.accountId)}/settings`)

const CURRENCIES: string[] = [
  'AUD - Australian Dollar',
  'CAD - Canadian Dollar',
  'EUR - Euro',
  'GBP - British Pound',
  'NZD - New Zealand Dollar',
  'USD - United States Dollar',
]
const COUNTRIES: string[] = ['Australia', 'Canada', 'New Zealand', 'United Kingdom', 'United States']

const title = ref('Australia')
const currency = ref('AUD - Australian Dollar')
const countries = ref<string[]>(['Australia', 'New Zealand'])
</script>

<template>
  <CurPage title="Region" eyebrow="Settings · Region" subtitle="Manage Region Details" :back-to="settingsPath">
    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpFormGrid :cols="1">
        <v-text-field v-model="title" label="Title *" />
        <v-select v-model="currency" :items="CURRENCIES" label="Currency *" />
        <v-select v-model="countries" :items="COUNTRIES" label="Countries *" multiple chips />
      </MpFormGrid>
    </v-card>
  </CurPage>
</template>
