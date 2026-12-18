<script setup lang="ts">
// DaVinci AI › Dashboard — live /commerce/:accountId/davinci/dashboard (docs/current-app/specs/davinci-dashboard.md).
// "Saved Analytics" with New Analysis, then a grid of saved-analysis cards: title, chart-type chip,
// ID and saved date, then the chart in a bordered box. New Analysis's target was not captured, so it
// stays disabled; clicking a card does nothing on live either.
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import DashboardChartWidget from '@/components/dashboards/widgets/DashboardChartWidget.vue'
import DashboardDonutWidget from '@/components/dashboards/widgets/DashboardDonutWidget.vue'
import { mp_component_chart_height } from '@/design-tokens/generated/tokens'
import CurPage from '../../../../kit/CurPage.vue'
import AnalysisPie from './AnalysisPie.vue'
import { savedAnalyses, savedDate } from './data'

const route = useRoute()
const analyses = computed(() => savedAnalyses(String(route.params.accountId)))
const icons = { line: 'chart-line', bar: 'chart-column', doughnut: 'donut', pie: 'chart-pie' }
const chartHeight = Number.parseInt(mp_component_chart_height, 10)
</script>

<template>
  <CurPage title="Saved Analytics">
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus" disabled>New Analysis</v-btn>
    </template>

    <div class="dv-analyses">
      <v-card v-for="analysis in analyses" :key="analysis.id" flat border rounded="lg" class="mp-card-inset dv-analysis">
        <div class="d-flex align-center justify-space-between ga-2">
          <h2 class="mp-section-title">{{ analysis.title }}</h2>
          <v-chip v-if="analysis.chartType" variant="outlined" size="small" :prepend-icon="icons[analysis.chartType]" class="flex-shrink-0">
            {{ analysis.chartType }}
          </v-chip>
        </div>
        <div class="text-caption text-medium-emphasis">ID: {{ analysis.id }} • Saved: {{ savedDate(analysis.saved) }}</div>
        <v-divider />
        <div class="text-body-2 font-weight-medium">Chart:</div>
        <v-card flat border rounded="lg" class="mp-card-inset mp-card-inset--compact">
          <div v-if="analysis.chart" class="dv-plot">
            <DashboardDonutWidget v-if="analysis.chartType === 'doughnut'" :data="analysis.chart" />
            <AnalysisPie v-else-if="analysis.chartType === 'pie'" :data="analysis.chart" :height="chartHeight" />
            <DashboardChartWidget v-else-if="analysis.chartType === 'line'" :data="analysis.chart" widget-type="timeseries" chart-variant="line" :height="chartHeight" />
            <DashboardChartWidget v-else :data="analysis.chart" widget-type="bar" :height="chartHeight" />
          </div>
          <MpEmptyState v-else title="No chart data available" :heading-level="3" />
        </v-card>
      </v-card>
    </div>
  </CurPage>
</template>

<style scoped>
.dv-analyses {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--mp-component-dialog-width-sm)), 1fr));
  gap: var(--mp-component-card-gap);
}

.dv-analysis {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: var(--mp-component-card-gapCompact);
}

.dv-plot {
  height: var(--mp-component-chart-height);
}
</style>
