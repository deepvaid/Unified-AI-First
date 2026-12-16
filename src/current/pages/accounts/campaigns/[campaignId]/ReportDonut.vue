<script setup lang="ts">
// A report card's donut (Email Delivery, Opens by Device, Sends by Domain). With figures it is the
// dashboard donut. With none, live draws no ring, only the centre figure and its legend
// ("0.00% Delivered" over "Soft Bounces 0.00% (0)"…), and so does this.
import { computed } from 'vue'
import DashboardDonutWidget from '@/components/dashboards/widgets/DashboardDonutWidget.vue'
import type { Figure } from './data'

const props = defineProps<{
  figures: Figure[]
  centerValue: string
  centerCaption?: string
}>()

const data = computed(() => ({
  kind: 'donut' as const,
  variant: 'ring' as const,
  segments: props.figures.map((f) => ({ label: f.label, value: f.value, formattedValue: f.text })),
  centerValue: props.centerValue,
  centerCaption: props.centerCaption,
}))
</script>

<template>
  <!-- Wrapped so the ring takes its own height, not what is left of a card its row stretched. -->
  <div v-if="figures.some((f) => f.value > 0)">
    <DashboardDonutWidget :data="data" />
  </div>
  <div v-else class="d-flex flex-column ga-6">
    <div class="d-flex flex-column align-center justify-center py-10">
      <span class="mp-kpi-value">{{ centerValue }}</span>
      <span v-if="centerCaption" class="mp-meta-label text-medium-emphasis">{{ centerCaption }}</span>
    </div>
    <dl v-if="figures.length" class="mp-label-value">
      <div v-for="figure in figures" :key="figure.label">
        <dt>{{ figure.label }}</dt>
        <dd>{{ figure.text }}</dd>
      </div>
    </dl>
  </div>
</template>
