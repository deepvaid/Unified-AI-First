<script setup lang="ts">
// Account & Billing › Overview — live /accounts/:accountId/account-&-billing
// (docs/current-app/specs/account-billing.md). Subscriptions and Usage, then Help & Support and Quick
// Actions, then the full-width "Need help?" card. The text actions open outside pages or mail live
// and were not followed, so they do nothing here.
import MpListRow from '@/components/MpListRow.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import BillingView from '@/views/Billing/BillingView.vue'
import { useTrialAccount } from '../../../kit/trialAccount'
import BillingPage from './BillingPage.vue'
import { HELP_ROWS, METERS, QUICK_ACTIONS, SUBSCRIPTIONS } from './data'

// An account someone signed up for has a plan of its own: the target app's page shows it.
const { account } = useTrialAccount()
</script>

<template>
  <BillingView v-if="account" />
  <BillingPage v-else tab="overview">
    <div class="d-flex flex-column ga-4">
      <v-row>
        <v-col cols="12" md="6">
          <v-card flat border rounded="lg" class="mp-card-inset h-100">
            <MpSectionHeader title="Subscriptions">
              <template #actions><v-btn variant="text">Manage Subscription</v-btn></template>
            </MpSectionHeader>
            <div class="d-flex flex-column ga-3">
              <MpListRow v-for="cloud in SUBSCRIPTIONS" :key="cloud.key" variant="boxed" emphasis="prominent" :title="cloud.name">
                <template #lead><v-avatar rounded="lg" color="primary" variant="tonal" :icon="cloud.icon" /></template>
                <template #subtitle>Plan: <span class="font-weight-bold">{{ cloud.plan }}</span></template>
                <template #trailing><MpStatusChip status="Active" type="subscription" size="sm" /></template>
              </MpListRow>
            </div>
          </v-card>
        </v-col>

        <v-col cols="12" md="6">
          <v-card flat border rounded="lg" class="mp-card-inset h-100">
            <MpSectionHeader title="Usage">
              <template #actions><v-btn variant="text">View details</v-btn></template>
            </MpSectionHeader>
            <div class="d-flex flex-column ga-8">
              <div v-for="meter in METERS" :key="meter.label" class="d-flex flex-column ga-2">
                <div class="d-flex align-center justify-space-between ga-2 text-body-2">
                  <span class="d-flex align-center ga-2 text-medium-emphasis">
                    <v-icon :icon="meter.icon" size="16" aria-hidden="true" />{{ meter.label }}
                  </span>
                  <span :class="meter.over ? 'text-error' : 'text-medium-emphasis'">{{ meter.value }}</span>
                </div>
                <v-progress-linear
                  :model-value="meter.pct"
                  :color="meter.over ? 'error' : 'primary'"
                  :height="6"
                  rounded
                  :aria-label="`${meter.label}: ${meter.value}`"
                />
              </div>
            </div>
          </v-card>
        </v-col>
      </v-row>

      <v-row>
        <v-col cols="12" md="6">
          <v-card flat border rounded="lg" class="mp-card-inset h-100">
            <MpSectionHeader title="Help & Support" />
            <MpListRow v-for="row in HELP_ROWS" :key="row.title" :title="row.title" :subtitle="row.subtitle">
              <template #lead><v-icon :icon="row.icon" class="text-medium-emphasis" aria-hidden="true" /></template>
              <template #trailing><v-btn variant="text">{{ row.action }}</v-btn></template>
            </MpListRow>
          </v-card>
        </v-col>

        <v-col cols="12" md="6">
          <v-card flat border rounded="lg" class="mp-card-inset h-100">
            <MpSectionHeader title="Quick Actions" />
            <MpListRow v-for="row in QUICK_ACTIONS" :key="row.title" variant="divided" :title="row.title" :subtitle="row.subtitle">
              <template #lead><v-icon :icon="row.icon" class="text-medium-emphasis" aria-hidden="true" /></template>
              <template #trailing><v-btn variant="text">{{ row.action }}</v-btn></template>
            </MpListRow>
          </v-card>
        </v-col>
      </v-row>

      <v-card flat border rounded="lg" class="mp-card-inset">
        <div class="d-flex ga-3">
          <v-avatar rounded="lg" color="primary" variant="tonal" icon="circle-help" />
          <div class="d-flex flex-column ga-3">
            <div>
              <h2 class="mp-section-title">Need help?</h2>
              <p class="text-body-2 text-medium-emphasis">Have questions about our plans or need help? Our team is here to help.</p>
            </div>
            <div class="d-flex flex-wrap ga-2">
              <!-- Live draws an empty pill here, with no text: kept, but off and hidden from assistive tech. -->
              <v-btn variant="outlined" disabled aria-hidden="true" class="ab-blank-pill" />
              <v-btn variant="outlined">View Support Tickets</v-btn>
            </div>
          </div>
        </div>
      </v-card>
    </div>
  </BillingPage>
</template>

<style scoped>
/* Live's empty pill is as wide as a labelled button. */
.ab-blank-pill {
  min-width: calc(var(--mp-space-64) * 2);
}
</style>
