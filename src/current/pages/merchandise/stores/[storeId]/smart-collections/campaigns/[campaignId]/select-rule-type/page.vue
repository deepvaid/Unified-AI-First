<script setup lang="ts">
// Merchandising › Collection Campaigns › Campaign Rule Type — live …/campaigns/:campaignId/select-rule-type
// (docs/current-app/specs/merchandising-unified.md): choose the kind of rule to add to the campaign.
// Promo cards inside a campaign were not seen, so that card opens nothing, as Default Merchandising's.
import CurPage from '../../../../../../../../kit/CurPage.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import { isExpired } from '@/merchandising/campaigns'
import CampaignMissing from '../../CampaignMissing.vue'
import { CAMPAIGN_TODAY, useCampaignPage } from '../../../../../campaignData'

const { campaign, listAt, campaignTrail } = useCampaignPage()
const base = `${listAt}/${campaign?.id ?? ''}`
const expired = !!campaign && isExpired(campaign, CAMPAIGN_TODAY)
</script>

<template>
  <CampaignMissing v-if="!campaign" />
  <CurPage
    v-else
    title="Select Rule Type"
    subtitle="Choose how you want to control product display: Merchandising rules sort products, Pinning rules pin products in specific positions, and Promo Cards showcase promotional content."
    :breadcrumb="campaignTrail('Campaign Rule Type')"
  >
    <MpAlert v-if="expired" tone="warning" live="off">Campaign expired. Extend the schedule and save the campaign to add rules.</MpAlert>
    <v-row v-else>
      <v-col cols="12" md="4">
        <MpOptionCard class="h-100" icon="pin" title="Add Pinning Rule" description="Configure and schedule pinning rules to pin specific products in collections." :to="`${base}/create-pinning`" :heading-level="2" />
      </v-col>
      <v-col cols="12" md="4">
        <MpOptionCard class="h-100" icon="shopping-bag" title="Add Merchandising Rule" description="Create scheduled rules to control product ranking, boost specific products, or apply business logic to search results." :to="`${base}/create-merchandising`" :heading-level="2" />
      </v-col>
      <v-col cols="12" md="4">
        <v-card flat border rounded="lg" class="mp-card-inset h-100 d-flex flex-column ga-3" aria-disabled="true">
          <div class="d-flex align-center justify-space-between ga-2">
            <v-avatar rounded="lg" color="surface-variant" variant="tonal" size="40"><v-icon icon="tag" size="20" class="text-disabled" /></v-avatar>
            <v-chip size="small" color="success" variant="tonal">Coming soon</v-chip>
          </div>
          <h2 class="text-subtitle-1 font-weight-bold text-disabled">Add Promo Card</h2>
          <p class="text-body-2 text-disabled">Create scheduled promo cards within the product grid to highlight offers and drive users to key pages.</p>
        </v-card>
      </v-col>
    </v-row>
  </CurPage>
</template>
