<script setup lang="ts">
// Account & Billing › Usage — live /accounts/:accountId/account-&-billing/usage
// (docs/current-app/specs/account-billing.md). Plan Usage's radios at the left; at the right the
// Marketing Contacts card (its gauge, the month's figures, and View Usage History, which opens the
// usage over time inline) and Metrics (a Monthly / Yearly select over the Email and SMS usage).
// Live's effect of the radios and of Yearly was not captured: they keep their choice and the figures
// stay.
import { ref } from 'vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import DashboardChartWidget from '@/components/dashboards/widgets/DashboardChartWidget.vue'
import DashboardGaugeWidget from '@/components/dashboards/widgets/DashboardGaugeWidget.vue'
import BillingPage from '../BillingPage.vue'
import { CONTACTS_HISTORY, CONTACTS_USAGE, EMAIL_USAGE, METRIC_PERIODS, PLAN_USAGE, SMS_USAGE } from '../data'

const plan = ref(PLAN_USAGE[0]!.value)
const historyOpen = ref(false)
const period = ref('Monthly')
</script>

<template>
  <BillingPage tab="usage">
    <v-row>
      <v-col cols="12" md="4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Plan Usage" />
          <!-- The card's title names the group; live has no label or message line under it. -->
          <v-radio-group v-model="plan" aria-label="Plan Usage" hide-details>
            <div class="d-flex flex-column ga-3">
              <MpListRow v-for="item in PLAN_USAGE" :key="item.value" variant="boxed">
                <v-radio :label="item.label" :value="item.value" />
              </MpListRow>
            </div>
          </v-radio-group>
        </v-card>
      </v-col>

      <v-col cols="12" md="8" class="d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <MpSectionHeader title="Marketing Contacts" />
          <div>
            <div class="text-body-2 font-weight-medium">Monthly Usage</div>
            <div class="text-caption text-medium-emphasis">Limit resets monthly</div>
          </div>
          <DashboardGaugeWidget :data="CONTACTS_USAGE.gauge" />
          <v-divider />
          <v-row dense>
            <v-col cols="6">
              <div class="text-body-1 font-weight-bold">{{ CONTACTS_USAGE.used }}</div>
              <div class="text-caption text-medium-emphasis">Used this month</div>
            </v-col>
            <v-col cols="6">
              <div class="text-body-1 font-weight-bold">{{ CONTACTS_USAGE.remaining }}</div>
              <div class="text-caption text-medium-emphasis">Remaining</div>
            </v-col>
          </v-row>
          <v-divider />
          <div class="d-flex justify-end">
            <v-btn variant="text" :append-icon="historyOpen ? 'chevron-up' : 'chevron-down'" :aria-expanded="historyOpen" @click="historyOpen = !historyOpen">
              {{ historyOpen ? 'Hide Usage History' : 'View Usage History' }}
            </v-btn>
          </div>
          <div v-if="historyOpen" class="d-flex flex-column ga-2">
            <div class="d-flex align-center justify-space-between ga-2">
              <h3 class="text-body-1 font-weight-medium">Usage over time</h3>
              <span class="d-flex align-center ga-1 text-caption text-medium-emphasis">
                <v-icon icon="clock" size="14" aria-hidden="true" />Upd 14h ago
              </span>
            </div>
            <DashboardChartWidget :data="CONTACTS_HISTORY" widget-type="bar" />
          </div>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <div class="d-flex align-center justify-space-between ga-4">
            <h2 class="mp-section-title">Metrics</h2>
            <!-- Live's select has no label: no message line under it either. -->
            <v-select v-model="period" :items="METRIC_PERIODS" aria-label="Metrics period" hide-details class="ab-period" />
          </div>
          <v-row>
            <v-col cols="12" sm="6">
              <v-card flat border rounded="lg" class="mp-card-inset h-100 d-flex flex-column ga-2">
                <div>
                  <h3 class="text-body-2 font-weight-medium">Email Usage</h3>
                  <div class="text-body-2">{{ EMAIL_USAGE.line }}</div>
                </div>
                <DashboardGaugeWidget :data="EMAIL_USAGE.gauge" />
              </v-card>
            </v-col>
            <v-col cols="12" sm="6">
              <v-card flat border rounded="lg" class="mp-card-inset h-100 d-flex flex-column ga-2">
                <div>
                  <h3 class="text-body-2 font-weight-medium">SMS Usage</h3>
                  <div class="text-body-2">{{ SMS_USAGE.line }}</div>
                </div>
                <DashboardChartWidget :data="SMS_USAGE.chart" widget-type="timeseries" chart-variant="line" />
              </v-card>
            </v-col>
          </v-row>
        </v-card>
      </v-col>
    </v-row>
  </BillingPage>
</template>

<style scoped>
/* Live's period select keeps a fixed width at the card's right. */
.ab-period {
  flex: 0 0 var(--mp-component-toolbar-searchWidth);
}
</style>
