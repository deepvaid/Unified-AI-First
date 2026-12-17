<script setup lang="ts">
// Merchandising › Collection Campaigns › a campaign's new merchandising rule — live …/campaigns/:campaignId/create-merchandising.
import RuleEditor from '../../../default-merchandising/RuleEditor.vue'
import CampaignMissing from '../../CampaignMissing.vue'
import { useCampaignPage } from '../../../../../campaignData'

const { campaign } = useCampaignPage()
</script>

<template>
  <RuleEditor v-if="campaign" :campaign="campaign" />
  <CampaignMissing v-else />
</template>
