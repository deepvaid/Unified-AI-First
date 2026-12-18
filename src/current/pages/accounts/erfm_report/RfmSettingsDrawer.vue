<script setup lang="ts">
// The RFM Settings drawer, as live (docs/current-app/specs/erfm-report.md › SETTINGS): three
// definition rows, the recalculation checkbox, Cancel and Apply (off until the box is ticked). The
// rows were not opened in the capture, so they keep their look and do not open.
import { ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'

const open = defineModel<boolean>({ required: true })
const acknowledged = ref(false)
watch(open, (isOpen) => {
  if (isOpen) acknowledged.value = false
})

const DEFINITIONS = ['Recency Definitions', 'Frequency Definitions', 'Monetary Definitions']
</script>

<template>
  <MpDrawerWrapper v-model="open" title="RFM Settings" subtitle="Configuration / setup the RFM module.">
    <v-expansion-panels variant="accordion" flat>
      <v-expansion-panel v-for="title in DEFINITIONS" :key="title">
        <v-expansion-panel-title readonly class="px-0">{{ title }}</v-expansion-panel-title>
      </v-expansion-panel>
    </v-expansion-panels>
    <v-checkbox v-model="acknowledged">
      <template #label>
        <span class="text-body-2">
          If you change the RFM definitions, the chart will be recalculated for the
          <strong>current 90-day period</strong> based on your updated definitions. Historical RFM data is
          stored with the definitions that was active at that time. Therefore, data saved under different
          criteria cannot be combined or viewed together in a single chart.
        </span>
      </template>
    </v-checkbox>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!acknowledged" @click="open = false">Apply</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
