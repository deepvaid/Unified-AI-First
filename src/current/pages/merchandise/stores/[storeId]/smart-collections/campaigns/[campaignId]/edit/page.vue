<script setup lang="ts">
// Merchandising › Collection Campaigns › Edit Campaign — live …/smart-collections/campaigns/:campaignId/edit.
import CampaignEditor from '../../CampaignEditor.vue'
import CampaignMissing from '../../CampaignMissing.vue'
import { useCampaignPage } from '../../../../../campaignData'

const { campaign } = useCampaignPage()
</script>

<template>
  <CampaignEditor v-if="campaign" :key="campaign.id" :campaign="campaign" />
  <CampaignMissing v-else />
</template>
