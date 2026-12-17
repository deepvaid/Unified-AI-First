<script setup lang="ts">
// Merchandising › Collection Campaigns › a campaign's merchandising rule — live …/campaigns/:campaignId/:ruleId/edit-merchandising.
import { useRoute } from 'vue-router'
import RuleEditor from '../../../../default-merchandising/RuleEditor.vue'
import CampaignMissing from '../../../CampaignMissing.vue'
import { useCampaignPage } from '../../../../../../campaignData'

const { campaign } = useCampaignPage()
const route = useRoute()
</script>

<template>
  <RuleEditor v-if="campaign" :key="String(route.params.ruleId)" :rule-id="String(route.params.ruleId)" :campaign="campaign" />
  <CampaignMissing v-else />
</template>
