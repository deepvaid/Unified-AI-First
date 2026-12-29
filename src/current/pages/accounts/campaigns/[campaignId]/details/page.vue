<script setup lang="ts">
// Campaign report › Details — live /accounts/:accountId/campaigns/:id/details
// (docs/current-app/specs/campaign-report.md). The campaign's card on the left (name, edit and delete,
// its type, ID, Report Created and its settings) and Tags on the right.
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import ReportHeader from '../ReportHeader.vue'
import { campaignOf, detailsOf } from '../data'

const route = useRoute()
const campaign = computed(() => campaignOf(route.params.campaignId))
const details = computed(() => detailsOf(campaign.value))
</script>

<template>
  <ReportHeader :name="campaign.name" tab="details">
    <v-row align="start">
      <v-col cols="12" md="4">
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-5">
          <div class="d-flex align-start ga-2">
            <h2 class="cur-report-details__name">{{ campaign.name }}</h2>
            <!-- Not pressed live: where they lead was not captured. -->
            <v-btn icon="pencil" variant="text" size="small" aria-label="Edit campaign" />
            <v-btn icon="trash-2" variant="text" size="small" aria-label="Delete campaign" />
          </div>
          <div v-if="details.type">
            <MpStatusChip :status="details.type" type="general" size="sm" variant="outlined" />
          </div>
          <dl class="mp-label-value cur-report-details__list">
            <div>
              <dt>ID</dt>
              <dd>{{ campaign.id }}</dd>
            </div>
          </dl>
          <v-divider />
          <dl class="mp-label-value cur-report-details__list">
            <div>
              <dt>Report Created</dt>
              <dd>{{ details.reportCreated }}</dd>
            </div>
          </dl>
          <v-divider />
          <div>
            <h3 class="mp-section-title mb-4">Details</h3>
            <dl class="mp-label-value cur-report-details__list">
              <div v-for="field in details.fields" :key="field.label">
                <dt>{{ field.label }}</dt>
                <dd class="cur-report-details__value">{{ field.value }}</dd>
              </div>
            </dl>
          </div>
        </v-card>
      </v-col>

      <v-col cols="12" md="8">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Tags (0)" />
          <p class="text-body-2">No Tags to show.</p>
        </v-card>
      </v-col>
    </v-row>
  </ReportHeader>
</template>

<style scoped>
.cur-report-details__name {
  flex: 1 1 auto;
  min-width: 0;
  font-size: var(--mp-fontSize-20);
  font-weight: var(--mp-fontWeight-bold);
  color: var(--on-surface);
}

/* Live stacks every pair in one column down the narrow card. */
.cur-report-details__list {
  grid-template-columns: minmax(0, 1fr);
  gap: var(--mp-space-16);
}

.cur-report-details__value {
  overflow-wrap: anywhere;
}
</style>
