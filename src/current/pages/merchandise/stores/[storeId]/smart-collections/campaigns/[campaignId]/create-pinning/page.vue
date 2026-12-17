<script setup lang="ts">
// Merchandising › Collection Campaigns › a campaign's new pinning rule — live …/campaigns/:campaignId/create-pinning.
import PinningEditor from '../../../default-merchandising/PinningEditor.vue'
import CampaignMissing from '../../CampaignMissing.vue'
import { useCampaignPage } from '../../../../../campaignData'

const { campaign } = useCampaignPage()
</script>

<template>
  <PinningEditor v-if="campaign" :campaign="campaign" />
  <CampaignMissing v-else />
</template>
