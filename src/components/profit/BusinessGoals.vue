<script setup lang="ts">
import { computed, ref } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { useToast } from '@/composables/useToast'
import { DEFAULT_GOALS, validGoals, type GoalPeriod, type GoalTargets } from '@/profit/goals'
import { useProfitStore } from '@/stores/useProfit'
import { formatCurrency as money } from '@/utils/formatCurrency'

const emit = defineEmits<{ period: [value: GoalPeriod] }>()
const profit = useProfitStore()
const toast = useToast()
const periods = [
  { value: 'year', label: 'Year' },
  { value: 'quarter', label: 'Quarter' },
  { value: 'month', label: 'Month' },
]
function selectPeriod(value: string | null) {
  if (value !== 'year' && value !== 'quarter' && value !== 'month') return
  profit.goalPeriod = value
  emit('period', value)
}
const metrics = [
  { key: 'revenue', label: 'Net revenue', color: 'primary' },
  { key: 'contribution', label: 'Contribution profit', color: 'secondary' },
] as const
const cards = computed(() => metrics.map(m => ({ ...m, ...profit.progress[m.key] })))
const elapsed = computed(() => profit.calendar.elapsed / profit.calendar.days * 100)
const open = ref(false)
const draft = ref({ revenue: '', contribution: '' })
const parse = (text: string) => /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(text.trim()) ? Number(text.replace(/,/g, '')) : NaN
const next = computed(() => ({ revenue: parse(draft.value.revenue), contribution: parse(draft.value.contribution) }))
function error(key: keyof GoalTargets) {
  const n = next.value[key]
  if (!Number.isSafeInteger(n) || n <= 0 || n >= 1e12) return 'Enter a whole dollar amount from 1 to 999,999,999,999.'
  if (key === 'contribution' && n > next.value.revenue) return 'Profit cannot exceed net revenue.'
  return ''
}
function fill(values: GoalTargets) {
  draft.value = { revenue: values.revenue.toLocaleString('en-US'), contribution: values.contribution.toLocaleString('en-US') }
}
function save() {
  if (!validGoals(next.value)) return
  if (profit.saveGoals(next.value)) toast.success('Annual goals saved')
  else toast.info('Goals updated for this session. Browser storage is unavailable.')
  open.value = false
}
</script>

<template>
  <section aria-label="Business goals">
    <div class="d-flex align-center flex-wrap gap-3 mb-3">
      <h2 class="text-subtitle-1 font-weight-bold">Business goals · {{ profit.calendar.label }}</h2>
      <span class="text-body-2 text-medium-emphasis">{{ elapsed.toFixed(1) }}% elapsed</span>
      <v-spacer />
      <MpSegmentedControl
        :model-value="profit.goalPeriod" :items="periods" size="sm" mandatory ariaLabel="Goal period"
        @update:model-value="selectPeriod"
      />
      <v-btn variant="outlined" size="small" prepend-icon="pencil" @click="fill(profit.targets); open = true">Edit goals</v-btn>
    </div>
    <v-row dense>
      <v-col v-for="card in cards" :key="card.key" cols="12" md="6">
        <v-card flat border rounded="lg" class="pa-4 h-100">
          <div class="d-flex align-center justify-space-between gap-2">
            <h3 class="text-body-2 font-weight-medium">{{ card.label }}</h3>
            <v-chip size="small" variant="tonal" :color="['Behind', 'Missed'].includes(card.status) ? 'warning' : 'success'">{{ card.status }}</v-chip>
          </div>
          <div class="d-flex align-baseline flex-wrap gap-2 mt-1">
            <strong class="text-h5 font-weight-bold">{{ money(card.actual) }}</strong>
            <span class="text-body-2 text-medium-emphasis">of {{ money(card.target) }}</span>
            <strong class="ms-auto text-body-2 font-weight-bold">{{ card.percent.toFixed(1) }}%</strong>
          </div>
          <div class="position-relative my-3">
            <v-progress-linear :aria-label="card.label + ' goal'" :model-value="Math.max(0, Math.min(100, card.percent))" :color="card.color" rounded />
            <span class="pace" :style="{ left: elapsed + '%' }" :title="'Expected by today ' + money(card.expected)" />
          </div>
          <div class="d-flex flex-wrap justify-space-between gap-2 text-body-2">
            <div v-for="item in [
              { label: 'Forecast', value: money(card.forecast) },
              { label: card.remaining ? 'Remaining' : 'Above goal', value: money(card.remaining || card.actual - card.target) },
              { label: 'Needed per day', value: card.needed === null ? '—' : money(card.needed) },
            ]" :key="item.label">
              <div class="text-caption text-medium-emphasis">{{ item.label }}</div>
              {{ item.value }}
            </div>
          </div>
        </v-card>
      </v-col>
    </v-row>
    <p class="text-caption text-medium-emphasis mt-2">The marker shows expected progress through today. Forecasts use the average daily pace for this calendar period.</p>
    <MpDrawerWrapper v-model="open" title="Edit annual goals" subtitle="Set targets for this calendar year">
      <form id="annual-goals" :inert="!open" class="pa-5" @submit.prevent="save">
        <v-row>
          <v-col v-for="metric in metrics" :key="metric.key" cols="12">
            <v-text-field v-model="draft[metric.key]" :label="metric.label + ' goal'" prefix="$" inputmode="numeric" :error-messages="error(metric.key)" />
          </v-col>
        </v-row>
        <p class="text-body-2 mt-5 mb-3">Net revenue excludes refunds and sales tax. Contribution profit is what remains after product costs, selling fees, shipping and marketing, before fixed costs and tax.</p>
        <p class="text-body-2 text-medium-emphasis mb-3">Monthly and quarterly targets follow the number of days in each period. Changing goals leaves sales and costs unchanged. Goals are saved for this account in this browser.</p>
        <v-btn variant="text" @click="fill(DEFAULT_GOALS)">Use demo targets</v-btn>
      </form>
      <template #footer>
        <v-btn variant="text" @click="open = false">Cancel</v-btn>
        <v-btn color="primary" form="annual-goals" type="submit" :disabled="!validGoals(next)">Save goals</v-btn>
      </template>
    </MpDrawerWrapper>
  </section>
</template>

<style scoped>
.pace {
  position: absolute;
  inset-block: calc(-1 * var(--mp-space-4));
  border-inline-start: thin solid rgb(var(--v-theme-on-surface));
}
</style>
