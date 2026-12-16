<script setup lang="ts">
// Opt-out Rate limits — live /accounts/:accountId/settings/opt-out-rate-limits
// (docs/current-app/specs/settings-opt-out-rate-limits.md). Save leaves the values as typed;
// Cancel puts them back. Live's Save waits for a change.
import { computed, ref } from 'vue'
import CurPage from '../../../../kit/CurPage.vue'

const savedOn = ref(false)
const savedRate = ref('3.00')
const on = ref(savedOn.value)
const rate = ref(savedRate.value)
const changed = computed(() => on.value !== savedOn.value || rate.value !== savedRate.value)

function cancel() {
  on.value = savedOn.value
  rate.value = savedRate.value
}
function save() {
  savedOn.value = on.value
  savedRate.value = rate.value
}
</script>

<template>
  <CurPage title="Opt-out Rate limits" eyebrow="Settings · Opt-out Rate limits">
    <div class="d-flex flex-column ga-4">
      <div class="d-flex align-center ga-4">
        <div class="flex-grow-1">
          <div class="font-weight-bold">Suspend numbers automatically</div>
          <div class="text-medium-emphasis">A number is paused as soon as its opt-out rate crosses the threshold below.</div>
        </div>
        <v-switch v-model="on" aria-label="Suspend numbers automatically" hide-details />
      </div>
      <v-divider />
      <v-text-field v-model="rate" label="Opt-out rate threshold" type="number" append-inner-icon="percent" :disabled="!on" />
      <a class="mp-link d-inline-flex align-center ga-1" href="#" @click.prevent>Learn more about opt-out rate limits<v-icon icon="external-link" size="16" aria-hidden="true" /></a>
      <div class="d-flex justify-end ga-2">
        <v-btn variant="text" @click="cancel">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!changed" @click="save">Save</v-btn>
      </div>
    </div>
  </CurPage>
</template>
