<script setup lang="ts">
// A campaign rule's own dates, in the pinning and merchandising rule editors: live's "Campaign Dates:
// <start> - <end>" with its ⓘ, the rule's date range and "Rule runs: …".
import { computed } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { rangeLabel } from '@/merchandising/campaigns'
import InfoTip from '../../../InfoTip.vue'
import { RULE_DATES_HINT, runsLabel, scheduleProblem, type StoreCampaign } from '../../../campaignData'
import DateRange from './DateRange.vue'

const props = defineProps<{
  campaign: StoreCampaign
  disabled?: boolean
}>()
const start = defineModel<string>('start', { required: true })
const end = defineModel<string>('end', { required: true })
const problem = computed(() => scheduleProblem(start.value, end.value, props.campaign))
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-3">
    <div class="d-flex align-center ga-1 text-body-2 font-weight-medium">
      Campaign Dates: {{ rangeLabel(campaign.start, campaign.end) }}
      <InfoTip :text="RULE_DATES_HINT" about="Campaign Dates" />
    </div>
    <MpFormGrid :cols="2">
      <DateRange v-model:start="start" v-model:end="end" :min="campaign.start" :max="campaign.end" :error="problem" :disabled="disabled" />
    </MpFormGrid>
    <p v-if="!problem" class="text-body-2 text-medium-emphasis">Rule runs: {{ runsLabel(start, end) }}.</p>
  </v-card>
</template>
