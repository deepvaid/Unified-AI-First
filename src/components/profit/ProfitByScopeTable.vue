<script setup lang="ts">
import { computed } from 'vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { amountOf, shareOf, type SplitBy, type Statement } from '@/profit/statement'
import { formatCurrency } from '@/utils/formatCurrency'

/**
 * ProfitByScopeTable — every sales channel, or every store, side by side: what each sold, what selling
 * it cost (each cost also as a share of that row's net revenue), and what was left. Choosing a row shows
 * that channel's or store's own statement.
 */
const props = defineProps<{
  groups: ReadonlyArray<{ label: string; statement: Statement }>
  by: SplitBy
  /** The row whose statement is showing. */
  selected: string | null
  /** The period in words: "9 Nov – 8 Dec 2026". */
  period: string
}>()

const emit = defineEmits<{ select: [label: string] }>()

const noun = computed(() => (props.by === 'channel' ? 'sales channel' : 'location'))

const rows = computed(() => props.groups.map(({ label, statement }) => ({
  label,
  statement,
  revenue: statement.revenue,
  cogs: amountOf(statement, 'cogs'),
  fees: amountOf(statement, 'paymentFees') + amountOf(statement, 'marketplaceFees'),
  shipping: amountOf(statement, 'shipping'),
  marketing: amountOf(statement, 'marketing'),
  contribution: statement.contribution,
  margin: statement.margin,
})))

const maxRevenue = computed(() => Math.max(...rows.value.map((row) => row.revenue), 1))

/** A cost as a minus with a true minus sign; nothing spent reads as a dash. */
const cost = (amount: number): string => (amount === 0 ? '—' : `−${formatCurrency(-amount)}`)
const money = (amount: number): string => (amount < 0 ? `−${formatCurrency(-amount)}` : formatCurrency(amount))
/** A cost as a share of its row's net revenue: "60.0%". Nothing spent, or nothing sold, shows no share. */
function share(statement: Statement, amount: number): string {
  const part = shareOf(statement, amount)
  return part === null || amount === 0 ? '' : `${(Math.abs(part) * 100).toFixed(1)}%`
}

// The name, what it sold and what was left always show; the costs in between drop out as the table
// narrows, and are on the row's own statement.
const headers = computed(() => [
  { title: props.by === 'channel' ? 'Sales channel' : 'Location', key: 'label', sortable: false },
  { title: 'Net revenue', key: 'revenue', align: 'end' as const },
  { title: 'Cost of goods', key: 'cogs', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Fees', key: 'fees', align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'Shipping', key: 'shipping', align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'Marketing', key: 'marketing', align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'Contribution profit', key: 'contribution', align: 'end' as const },
  { title: 'Margin', key: 'margin', align: 'end' as const, hideBelow: 'sm' as const },
])
const { visibleHeaders } = useResponsiveTableHeaders(headers)
</script>

<template>
  <v-card flat border rounded="lg" class="profit-scopes overflow-hidden">
    <div class="profit-scopes__head">
      <MpSectionHeader
        :title="by === 'channel' ? 'Profit by sales channel' : 'Profit by location'"
        :description="`What each ${noun} sold and kept, ${period}, with each cost as a share of its revenue. Choose one to see its statement.`"
      />
    </div>

    <v-data-table
      v-if="rows.length"
      :headers="visibleHeaders"
      :items="rows"
      item-value="label"
      density="comfortable"
      :items-per-page="-1"
      hide-default-footer
      :row-props="({ item }) => ({ class: item.label === selected ? 'profit-scopes__row--selected' : undefined })"
    >
      <template #item.label="{ item }">
        <button
          type="button"
          class="mp-link profit-scopes__name"
          :aria-pressed="item.label === selected"
          :aria-label="`Show the statement for ${item.label}`"
          @click="emit('select', item.label)"
        >
          {{ item.label }}
        </button>
      </template>
      <template #item.revenue="{ item }">
        <div class="profit-scopes__revenue">
          <span class="profit-scopes__track" aria-hidden="true">
            <span class="profit-scopes__fill" :style="{ width: `${(item.revenue / maxRevenue) * 100}%` }" />
          </span>
          <span class="num font-weight-medium">{{ money(item.revenue) }}</span>
        </div>
      </template>
      <template #item.cogs="{ item }">
        <span class="num">{{ cost(item.cogs) }}</span>
        <span v-if="share(item.statement, item.cogs)" class="profit-scopes__share num">{{ share(item.statement, item.cogs) }}<span class="d-sr-only"> of its revenue</span></span>
      </template>
      <template #item.fees="{ item }">
        <span class="num">{{ cost(item.fees) }}</span>
        <span v-if="share(item.statement, item.fees)" class="profit-scopes__share num">{{ share(item.statement, item.fees) }}<span class="d-sr-only"> of its revenue</span></span>
      </template>
      <template #item.shipping="{ item }">
        <span class="num">{{ cost(item.shipping) }}</span>
        <span v-if="share(item.statement, item.shipping)" class="profit-scopes__share num">{{ share(item.statement, item.shipping) }}<span class="d-sr-only"> of its revenue</span></span>
      </template>
      <template #item.marketing="{ item }">
        <span class="num">{{ cost(item.marketing) }}</span>
        <span v-if="share(item.statement, item.marketing)" class="profit-scopes__share num">{{ share(item.statement, item.marketing) }}<span class="d-sr-only"> of its revenue</span></span>
      </template>
      <template #item.contribution="{ item }">
        <span class="num font-weight-bold" :class="{ 'text-error': item.contribution < 0 }">{{ money(item.contribution) }}</span>
      </template>
      <template #item.margin="{ item }"><span class="num">{{ item.revenue > 0 ? `${(item.margin * 100).toFixed(1)}%` : '—' }}</span></template>
    </v-data-table>

    <MpEmptyState
      v-else
      icon="bar-chart-3"
      title="No sales in this period"
      :description="`Profit by ${noun} shows here once orders are recorded.`"
    />
  </v-card>
</template>

<style scoped>
.profit-scopes__head {
  padding: var(--mp-component-card-padding);
}

/* A link that is a button: it chooses the row, it does not go anywhere. */
.profit-scopes__name {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-weight: var(--mp-fontWeight-medium);
  text-align: start;
  cursor: pointer;
}

.profit-scopes__revenue {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--mp-space-12);
}

.profit-scopes__track {
  flex: 0 1 var(--mp-space-80);
  height: var(--mp-space-8);
  border-radius: var(--mp-radius-full);
  background: var(--surface-secondary);
  overflow: hidden;
}

.profit-scopes__fill {
  display: block;
  height: 100%;
  border-radius: var(--mp-radius-full);
  background: var(--pos);
}

/* An amount stays on one line: "−$3,514" could break between its sign and its figure. */
.profit-scopes .num {
  white-space: nowrap;
}

/* A cost's share of the row's net revenue, under the amount. */
.profit-scopes__share {
  display: block;
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
}

.profit-scopes :deep(.profit-scopes__row--selected) > td {
  background: var(--accent-soft);
}
</style>
