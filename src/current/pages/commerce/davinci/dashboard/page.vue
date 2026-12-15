<script setup lang="ts">
// DaVinci AI › Dashboard — live /commerce/:accountId/davinci/dashboard (docs/current-app/specs/davinci-dashboard.md).
// "Saved Analytics" with New Analysis, then a grid of saved-analysis cards: title, chart-type chip,
// ID and saved date, then the chart in a bordered box. New Analysis's target was not captured, so it
// does nothing; clicking a card does nothing on live either.
import DashboardChartWidget from '@/components/dashboards/widgets/DashboardChartWidget.vue'
import { mp_component_chart_height } from '@/design-tokens/generated/tokens'
import CurPage from '../../../../kit/CurPage.vue'
import { savedAnalyses, savedDate } from './data'

const chartHeight = Number.parseInt(mp_component_chart_height, 10)
</script>

<template>
  <CurPage title="Saved Analytics">
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus">New Analysis</v-btn>
    </template>

    <v-row>
      <v-col v-for="analysis in savedAnalyses" :key="analysis.id" cols="12" md="6">
        <v-card flat border rounded="lg" class="mp-card-inset dv-analysis">
          <div class="d-flex align-center justify-space-between ga-2">
            <h2 class="mp-section-title">{{ analysis.title }}</h2>
            <v-chip variant="outlined" size="small" prepend-icon="chart-column">{{ analysis.chartType }}</v-chip>
          </div>
          <div class="text-caption text-medium-emphasis">ID: {{ analysis.id }} • Saved: {{ savedDate(analysis.saved) }}</div>
          <v-divider />
          <div class="text-body-2 font-weight-medium">Chart:</div>
          <v-card flat border rounded="lg" class="mp-card-inset mp-card-inset--compact">
            <DashboardChartWidget :data="analysis.chart" widget-type="bar" :height="chartHeight" />
          </v-card>
        </v-card>
      </v-col>
    </v-row>
  </CurPage>
</template>

<style scoped>
.dv-analysis {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gapCompact);
}
</style>
