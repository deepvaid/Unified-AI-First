<script setup lang="ts">
// Merchandising › Collection Campaigns › a campaign's pinning rule — live …/campaigns/:campaignId/:ruleId/edit-pinning.
import { useRoute } from 'vue-router'
import PinningEditor from '../../../../default-merchandising/PinningEditor.vue'
import CampaignMissing from '../../../CampaignMissing.vue'
import { useCampaignPage } from '../../../../../../campaignData'

const { campaign } = useCampaignPage()
const route = useRoute()
</script>

<template>
  <PinningEditor v-if="campaign" :key="String(route.params.ruleId)" :rule-id="String(route.params.ruleId)" :campaign="campaign" />
  <CampaignMissing v-else />
</template>
