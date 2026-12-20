<script setup lang="ts">
import { computed } from 'vue'
import BusinessGoals from '@/components/profit/BusinessGoals.vue'
import DashboardWidgetCard from '@/components/dashboards/DashboardWidgetCard.vue'
import { buildPreviewWidget } from '@/components/dashboards/wizard/buildPreviewWidget'
import { operatingTotal } from '@/profit/inputs'
import { getMetricDescriptor } from '@/stores/dashboards/metricCatalog'
import type { DashboardFilterState, DashboardMetricId, DashboardWidget } from '@/stores/dashboards/types'
import { useAccountsStore } from '@/stores/useAccounts'
import { useProfitStore } from '@/stores/useProfit'
import { formatCurrency } from '@/utils/formatCurrency'

// Analytics › Profit › Overview: the owner view. This month so far against the same days last month:
// what to act on, five headline figures, each cost as a share of revenue, where the profit comes from,
// break-even and a watch list.
// The rules are in src/profit/ownerView.ts. Every block is one of the dashboard's own widgets, drawn by
// the dashboard's own card, so the report and the dashboard's Overview show the same thing the same way.
const emit = defineEmits<{
  /** "Edit fixed costs": the costs card is on the statement. */
  editCosts: []
}>()

const profit = useProfitStore()
const accounts = useAccountsStore()

const period = computed(() => profit.ownerView.period)
const fixedCosts = computed(() => (profit.inputs.operating ? operatingTotal(profit.inputs.operating) : null))

/** The widget the dashboard would make for a metric, with the metric's own title and look. */
function widgetFor(metricId: DashboardMetricId, subtitle?: string): DashboardWidget {
  const descriptor = getMetricDescriptor(metricId)!
  return buildPreviewWidget({ widgetId: metricId, type: descriptor.defaultWidgetType, title: descriptor.defaultTitle, subtitle, dataSource: descriptor.dataSource, metricId, descriptor })
}

const ALERTS = widgetFor('commerce_profit_alerts')
const KPIS = [
  widgetFor('commerce_profit_net_revenue'),
  widgetFor('commerce_profit_gross_margin'),
  widgetFor('commerce_profit_contribution'),
  widgetFor('commerce_profit_orders'),
  widgetFor('commerce_profit_returning'),
]
const LISTS = [
  widgetFor('commerce_profit_cost_shares', 'Each cost as a share of net revenue · this month'),
  widgetFor('commerce_profit_by_category', 'Gross profit and margin by category · this month'),
  widgetFor('commerce_profit_breakeven'),
  widgetFor('commerce_profit_watch_list', 'Stock, refunds, orders and ads'),
]

// Match the report’s month-to-date heading.
const FILTERS: DashboardFilterState = { rangePreset: 'month_to_date', grain: 'daily', comparison: 'previous_period' }
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <BusinessGoals :key="accounts.activeId" />
    <p class="profit-overview__period">
      This month so far, <strong>{{ period.label }}</strong>, against the same days last month ({{ period.previousLabel }}).
      <template v-if="fixedCosts !== null">Fixed costs are {{ formatCurrency(fixedCosts) }} a month.</template>
      {{ ' ' }}
      <button type="button" class="mp-link profit-overview__edit" @click="emit('editCosts')">
        {{ fixedCosts === null ? 'Add fixed costs' : 'Edit fixed costs' }}
      </button>
    </p>

    <DashboardWidgetCard :account-id="accounts.activeId" :widget="ALERTS" :filters="FILTERS" :show-actions="false" />

    <div class="profit-overview__kpis">
      <DashboardWidgetCard v-for="widget in KPIS" :key="widget.id" :account-id="accounts.activeId" :widget="widget" :filters="FILTERS" :show-actions="false" />
    </div>

    <div class="profit-overview__lists">
      <DashboardWidgetCard v-for="widget in LISTS" :key="widget.id" :account-id="accounts.activeId" :widget="widget" :filters="FILTERS" :show-actions="false" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.profit-overview__period {
  margin: 0;
  font-size: var(--mp-fontSize-14);
  color: var(--on-surface-muted);
}

.profit-overview__period strong {
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--on-surface);
}

/* A link that is a button: it opens the costs card, it does not go to another page. */
.profit-overview__edit {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  cursor: pointer;
}

.profit-overview__kpis,
.profit-overview__lists {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--mp-component-card-gap);
}

/* How many cards share a row follows the page's own width (the Profit report is the container): the five
   figures go two and two and one, then three and two, then all five; the four lists go two by two. */
@container (min-width: #{$mp-layout-tableColumnsSm}) and (max-width: #{$mp-layout-tableColumnsMd - 0.02px}) {
  .profit-overview__kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .profit-overview__kpis > :last-child {
    grid-column: 1 / -1;
  }
}

@container (min-width: #{$mp-layout-tableColumnsMd}) and (max-width: #{$mp-layout-tableColumnsLg - 0.02px}) {
  .profit-overview__kpis {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }

  .profit-overview__kpis > * {
    grid-column: span 2;
  }

  .profit-overview__kpis > :nth-child(n + 4) {
    grid-column: span 3;
  }

  .profit-overview__lists {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@container (min-width: #{$mp-layout-tableColumnsLg}) {
  .profit-overview__kpis {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }

  .profit-overview__lists {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
