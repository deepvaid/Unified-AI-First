<script setup lang="ts">
// Account & Billing › Subscriptions — live /accounts/:accountId/account-&-billing/subscriptions
// (docs/current-app/specs/account-billing.md). The heading, then one card per cloud: its plan, start
// date, billing cycle and next renewal, the Active chip, and when the next payment is charged.
import MpListRow from '@/components/MpListRow.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import BillingPage from '../BillingPage.vue'
import { SUBSCRIPTIONS, shortDate } from '../data'
</script>

<template>
  <BillingPage tab="subscriptions">
    <div>
      <MpSectionHeader title="Subscriptions" />
      <div class="d-flex flex-column ga-3">
        <v-card v-for="cloud in SUBSCRIPTIONS" :key="cloud.key" flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-3">
          <div>
            <MpListRow emphasis="prominent" :title="cloud.name">
              <template #lead><v-avatar rounded="lg" color="primary" variant="tonal" :icon="cloud.icon" /></template>
              <template #subtitle>Plan: <span class="font-weight-bold">{{ cloud.plan }}</span></template>
              <template #trailing><MpStatusChip status="Active" type="subscription" size="sm" /></template>
            </MpListRow>
            <p class="d-flex flex-wrap gc-4 text-body-2">
              <span><span class="text-medium-emphasis">Start date:</span> <span class="font-weight-bold">{{ shortDate(cloud.start) }}</span></span>
              <span><span class="text-medium-emphasis">Billing cycle:</span> <span class="font-weight-bold">Monthly</span></span>
              <span><span class="text-medium-emphasis">Next renewal:</span> <span class="font-weight-bold">{{ shortDate(cloud.next) }}</span></span>
            </p>
          </div>
          <v-divider />
          <p class="d-flex align-center ga-2 text-body-2 text-success font-weight-medium">
            <v-icon icon="circle-check" size="16" aria-hidden="true" />Next payment will be charged on {{ shortDate(cloud.next) }}
          </p>
        </v-card>
      </div>
    </div>
  </BillingPage>
</template>
