<script setup lang="ts">
// Conversion Attribution — live /accounts/:accountId/settings/conversion-attribute
// (docs/current-app/specs/settings-conversion-attribution.md). Captured with the master toggle off;
// switching it on enables the rest, all in one form card. Save leaves the values as typed; Cancel puts them back.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormField from '@/components/MpFormField.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const accountId = String(useRoute().params.accountId)

const DEFAULTS = { enabled: false, opened: 'opened', status: 'any', exclude: true, days: 7 }
const saved = ref({ ...DEFAULTS })
const enabled = ref(saved.value.enabled)
const opened = ref(saved.value.opened)
const status = ref(saved.value.status)
const exclude = ref(saved.value.exclude)
const days = ref(saved.value.days)
const refresh = ref(false)

const changed = computed(
  () =>
    enabled.value !== saved.value.enabled || opened.value !== saved.value.opened || status.value !== saved.value.status ||
    exclude.value !== saved.value.exclude || days.value !== saved.value.days,
)

function step(by: number) {
  days.value = Math.min(30, Math.max(1, Number(days.value) + by))
}
function cancel() {
  enabled.value = saved.value.enabled
  opened.value = saved.value.opened
  status.value = saved.value.status
  exclude.value = saved.value.exclude
  days.value = saved.value.days
}
function save() {
  saved.value = { enabled: enabled.value, opened: opened.value, status: status.value, exclude: exclude.value, days: Number(days.value) }
}
</script>

<template>
  <CurPage title="Conversion Attribution" eyebrow="Settings · Conversion Attribution" :back-to="cur(`/accounts/${accountId}/settings`)">
    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
      <p class="text-medium-emphasis">
        Set up the attribution parameters for the Last-Touch attribution model.
        <a class="mp-link" href="#" @click.prevent>Learn more.</a>
      </p>
      <v-switch v-model="enabled" label="Enable Last-Touch attribution" hide-details />
      <MpFormField label="Attribute email conversions to">
        <v-radio-group v-model="opened" :disabled="!enabled" hide-details>
          <v-radio label="Campaigns that were most recently opened only" value="opened" />
          <v-radio label="Campaigns that were most recently clicked only" value="clicked" />
          <v-radio label="Campaigns that were either most recently opened or clicked" value="either" />
        </v-radio-group>
      </MpFormField>
      <v-divider />
      <MpFormField label="Order Status">
        <v-radio-group v-model="status" :disabled="!enabled" hide-details>
          <v-radio label="Any order status" value="any" />
          <v-radio label="Include only orders with status" value="include" />
          <v-radio label="Exclude all orders with status" value="exclude" />
        </v-radio-group>
      </MpFormField>
      <v-divider />
      <v-switch v-model="exclude" label="Exclude campaigns with unsubscribes and spam complaints" :disabled="!enabled" hide-details />
      <v-divider />
      <MpFormField label="Attribution Window">
        <p class="text-caption text-medium-emphasis mb-3">You can select minimum 1 day and maximum 30 days.</p>
        <div class="d-flex align-center ga-2">
          <v-btn icon="minus" variant="outlined" size="small" aria-label="Decrease days" :disabled="!enabled" @click="step(-1)" />
          <v-text-field v-model="days" type="number" aria-label="Attribution window in days" :disabled="!enabled" hide-details class="cur-days" />
          <v-btn icon="plus" variant="outlined" size="small" aria-label="Increase days" :disabled="!enabled" @click="step(1)" />
          <span>day(s)</span>
        </div>
      </MpFormField>
      <v-divider />
      <div class="d-flex ga-2">
        <v-btn variant="outlined" @click="cancel">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!changed" @click="save">Save</v-btn>
      </div>
      <div class="d-flex align-center ga-2">
        <v-switch v-model="refresh" label="Refresh previous attributions" hide-details />
        <v-icon icon="info" size="18" class="text-medium-emphasis" aria-label="About refreshing previous attributions" />
      </div>
    </v-card>
  </CurPage>
</template>

<style scoped>
.cur-days {
  max-width: var(--mp-space-80);
}
</style>
