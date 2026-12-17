<script setup lang="ts">
// Merchandising › Collection Campaigns › Create New Campaign — live …/smart-collections/campaigns/create
// (docs/current-app/specs/merchandising-unified.md). A name and a date range; saving opens the new
// campaign, where its rules are added. What stops a save is src/merchandising/campaigns.ts.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import CurPage from '../../../../../../../kit/CurPage.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { useToast } from '@/composables/useToast'
import { campaignProblems } from '@/merchandising/campaigns'
import { CAMPAIGN_TODAY, TIME_ZONE, useStoreCampaigns } from '../../../../campaignData'
import { newId, useMerchPage } from '../../../../merch'
import DateRange from '../DateRange.vue'

const { store, trail, at } = useMerchPage()
const router = useRouter()
const { success } = useToast()
const campaigns = useStoreCampaigns(store)
const listAt = at('smart-collections/campaigns')

const name = ref('')
const start = ref('')
const end = ref('')
/** Problems are said once Save has been tried. */
const tried = ref(false)
const problems = computed<{ name?: string; dates?: string }>(() =>
  (tried.value ? campaignProblems({ name: name.value, start: start.value, end: end.value }, [], CAMPAIGN_TODAY) : {}))

function save() {
  tried.value = true
  if (problems.value.name || problems.value.dates) return
  const id = newId('campaign')
  campaigns.push({ id, name: name.value.trim(), enabled: true, start: start.value, end: end.value, rules: [] })
  success('Campaign successfully created')
  router.push(`${listAt}/${id}/edit`)
}
</script>

<template>
  <CurPage title="Create a New Campaign" :breadcrumb="trail('Smart Collections', ['Collection Campaigns', listAt], 'Create New Campaign')">
    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-2">
      <h2 class="text-subtitle-1 font-weight-bold">Schedule your rules with Campaigns</h2>
      <p class="text-body-2 text-medium-emphasis">
        Set up a merchandising campaign to control how products are displayed across your collections. Add campaign details, configure rules for pinning, merchandising, or promo cards, and launch to start driving engagement.
      </p>
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
      <MpFormGrid :cols="2">
        <v-text-field v-model="name" class="mp-form-grid__full" label="Campaign Name *" :error-messages="problems.name" />
        <DateRange v-model:start="start" v-model:end="end" :error="problems.dates" />
      </MpFormGrid>
      <p class="text-body-2 text-medium-emphasis">Scheduling uses your time zone ({{ TIME_ZONE }}): 00:00 on the start date to 23:59 on the end date.</p>
      <MpAlert tone="info" live="off">Once you hit save, you will be automatically redirected to your campaign and can start adding rules.</MpAlert>
      <div class="d-flex justify-end ga-2">
        <v-btn variant="text" :to="listAt">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
      </div>
    </v-card>
  </CurPage>
</template>
