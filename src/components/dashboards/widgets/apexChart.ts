import { defineAsyncComponent } from 'vue'
import ChartMissing from './ChartMissing.vue'

/** ApexCharts, loaded with the first chart on a page: one for every widget, with a message where it cannot be loaded. */
export const ApexChart = defineAsyncComponent({
  loader: async () => (await import('vue3-apexcharts')).default,
  suspensible: false,
  errorComponent: ChartMissing,
})
