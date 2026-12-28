<script setup lang="ts">
import { computed, ref } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { useToast } from '@/composables/useToast'
import { DEFAULT_GOALS, validGoals, type GoalPeriod, type GoalTargets } from '@/profit/goals'
import { useAccountsStore } from '@/stores/useAccounts'
import { useProfitStore } from '@/stores/useProfit'
import { formatCurrency as money } from '@/utils/formatCurrency'

const emit = defineEmits<{ period: [value: GoalPeriod] }>()
const profit = useProfitStore()
const accounts = useAccountsStore()
const toast = useToast()
const periods = [
  { value: 'year', label: 'Year' },
  { value: 'quarter', label: 'Quarter' },
  { value: 'month', label: 'Month' },
]
function selectPeriod(value: string | null) {
  if (value !== 'year' && value !== 'quarter' && value !== 'month') return
  profit.chooseGoalPeriod(value)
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
  // Nothing has been set yet, and nothing typed.
  if (!profit.hasGoals && !draft.value[key].trim()) return ''
  const n = next.value[key]
  if (!Number.isSafeInteger(n) || n <= 0 || n >= 1e12) return 'Enter a whole dollar amount from 1 to 999,999,999,999.'
  if (key === 'contribution' && n > next.value.revenue) return 'Profit cannot exceed net revenue.'
  return ''
}
function fill(values: GoalTargets) {
  if (!validGoals(values)) draft.value = { revenue: '', contribution: '' }
  else draft.value = { revenue: values.revenue.toLocaleString('en-US'), contribution: values.contribution.toLocaleString('en-US') }
}
function edit() {
  fill(profit.targets)
  open.value = true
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
      <template v-if="profit.hasGoals">
        <span class="text-body-2 text-medium-emphasis">{{ elapsed.toFixed(1) }}% elapsed</span>
        <v-spacer />
        <MpSegmentedControl
          :model-value="profit.goalPeriod" :items="periods" size="sm" mandatory ariaLabel="Goal period"
          @update:model-value="selectPeriod"
        />
        <v-btn variant="outlined" size="small" prepend-icon="pencil" @click="edit">Edit goals</v-btn>
      </template>
    </div>
    <v-card v-if="!profit.hasGoals" flat border rounded="lg">
      <MpEmptyState
        icon="target"
        title="No goals yet"
        description="Say what you want to sell and keep this year, and see each day whether you are on pace."
        action-label="Set goals"
        :heading-level="3"
        @action="edit"
      />
    </v-card>
    <v-row v-else dense>
      <v-col v-for="card in cards" :key="card.key" cols="12" md="6">
        <v-card flat border rounded="lg" class="mp-card-inset h-100">
          <div class="d-flex align-center justify-space-between gap-2">
            <h3 class="text-body-2 font-weight-medium">{{ card.label }}</h3>
            <MpStatusChip :status="card.status" />
          </div>
          <div class="d-flex align-baseline flex-wrap ga-1 mt-1">
            <strong class="text-h5 font-weight-bold">{{ money(card.actual) }}</strong>
            <!-- Where the line is too long, the target and the percentage go down together. -->
            <span class="d-flex align-baseline flex-grow-1 justify-space-between ga-1 text-body-2">
              <span class="text-medium-emphasis">of {{ money(card.target) }}</span>
              <strong class="font-weight-bold">{{ card.percent.toFixed(1) }}%</strong>
            </span>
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
    <p v-if="profit.hasGoals" class="text-caption text-medium-emphasis mt-2">The marker shows expected progress through today. Forecasts use the average daily pace for this calendar period.</p>
    <MpDrawerWrapper v-model="open" :title="profit.hasGoals ? 'Edit annual goals' : 'Set annual goals'" subtitle="Set targets for this calendar year">
      <form id="annual-goals" :inert="!open" @submit.prevent="save">
        <MpFormGrid>
          <v-text-field v-for="metric in metrics" :key="metric.key" v-model="draft[metric.key]" :label="metric.label + ' goal'" prefix="$" inputmode="numeric" :error-messages="error(metric.key)" />
          <p class="text-body-2">Net revenue excludes refunds and sales tax. Contribution profit is what remains after product costs, selling fees, shipping and marketing, before fixed costs and tax.</p>
          <p class="text-body-2 text-medium-emphasis">Monthly and quarterly targets follow the number of days in each period. Changing goals leaves sales and costs unchanged. Goals are saved for this account in this browser.</p>
        </MpFormGrid>
      </form>
      <template v-if="!accounts.signedUp" #footerStart>
        <v-btn variant="text" @click="fill(DEFAULT_GOALS)">Use demo targets</v-btn>
      </template>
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
  border-inline-start: thin solid var(--on-surface);
}
</style>
