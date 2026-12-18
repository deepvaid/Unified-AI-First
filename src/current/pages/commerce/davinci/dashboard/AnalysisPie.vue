<script setup lang="ts">
import { computed, provide } from 'vue'
import DashboardPieWidget from '@/components/dashboards/widgets/DashboardPieWidget.vue'
import { CHART_PALETTE_OVERRIDE, makeTreatment, useChartTheme } from '@/plugins/chartPalette'
import type { DashboardSeriesData } from '@/stores/dashboards/types'

const props = defineProps<{ data: DashboardSeriesData; height: number }>()

// The shared pie draws a ring by default. Close the hole for just this chart, keeping the theme palette.
const { theme } = useChartTheme()
provide(CHART_PALETTE_OVERRIDE, computed(() => ({
  ...theme.value,
  treatment: makeTreatment({ donut: { size: '0%', cornerRadius: 0, spacing: 0 } }),
})))
const label = computed(() => props.data.labels.map((name, i) => `${name} ${props.data.series[0]!.data[i]}%`).join(', '))
</script>

<template>
  <DashboardPieWidget class="dv-pie" :data="data" :height="height" :aria-label="`Pie chart, ${label}`" />
</template>

<style scoped>
/* The tooltip gives the value. There is no hole for the ring's duplicate hover label. */
.dv-pie :deep(.apexcharts-datalabels-group) {
  display: none;
}
</style>
