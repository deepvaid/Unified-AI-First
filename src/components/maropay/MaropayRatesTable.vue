<script setup lang="ts">
import { computed } from 'vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MaropayMethodMark from './MaropayMethodMark.vue'
import { markFor } from '@/maropay/methodMarks'
import { METHOD_CATEGORY_LABELS, METHOD_STATUS_LABELS } from '@/maropay/model'
import type { MethodCategory, PaymentMethodCatalogEntry } from '@/maropay/model'
import { applyRate, formatMoney, subtract, zero, type Money, type RateCard } from '@/maropay/money'

// Rates by payment method, grouped by category. The sample is illustrative —
// the business's applicable rates are shown again before terms are accepted.

const props = withDefaults(defineProps<{
  methods: PaymentMethodCatalogEntry[]
  /** Hide methods this account can't use. */
  hideUnavailable?: boolean
  /** Line under the table; the default suits screens shown before the terms are accepted. */
  caption?: string
  /** Adds a column with what each method leaves of an order this size. */
  order?: Money
}>(), {
  hideUnavailable: false,
  caption: 'Illustrative rates. The rates that apply to your business are shown before you accept the terms. No additional Maropay fee.',
})

const ORDER: MethodCategory[] = ['cards', 'wallets', 'bnpl', 'local']

/** Never below nothing: on a very small order a fixed fee can be more than the order. */
function keptOf(order: Money, rate: RateCard): string {
  const kept = subtract(order, applyRate(order, rate))
  return formatMoney(kept.amount > 0 ? kept : zero(order.currency))
}

const rows = computed(() =>
  ORDER.flatMap((category) =>
    props.methods
      .filter((m) => m.category === category && (!props.hideUnavailable || m.availability !== 'unavailable'))
      .map((m) => ({
        id: m.id,
        mark: markFor(m.id),
        label: m.label,
        category: METHOD_CATEGORY_LABELS[category],
        rate: m.rate.label,
        kept: props.order ? keptOf(props.order, m.rate) : null,
        status: METHOD_STATUS_LABELS[m.availability],
        note: m.availability === 'unavailable' ? m.reviewNote : m.availability === 'setup_required' ? 'Needs a short review first' : null,
      })),
  ),
)
</script>

<template>
  <div class="maropay-rates" :class="{ 'maropay-rates--order': order }">
    <v-table density="compact" class="maropay-rates__table">
      <thead>
        <tr>
          <th scope="col">Method</th>
          <th scope="col" class="d-none" :class="order ? 'd-lg-table-cell' : 'd-sm-table-cell'">Type</th>
          <!-- With an order, a phone keeps what is left of it and says the rate under the method. -->
          <th scope="col" class="text-end" :class="{ 'd-none d-sm-table-cell': order }">Rate</th>
          <th v-if="order" scope="col" class="text-end">You keep</th>
          <th scope="col" class="d-none d-sm-table-cell">Availability</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.id">
          <td>
            <span class="maropay-rates__method">
              <MaropayMethodMark :mark="row.mark" size="sm" decorative />
              {{ row.label }}
            </span>
            <!-- A phone has no room for the Type and Availability columns. -->
            <div class="d-sm-none pb-2">
              <div class="maropay-rates__note">{{ order ? row.rate : row.category }}</div>
              <MpStatusChip :status="row.status" type="method" size="sm" />
              <div v-if="row.note" class="maropay-rates__note">{{ row.note }}</div>
            </div>
          </td>
          <td class="d-none text-medium-emphasis" :class="order ? 'd-lg-table-cell' : 'd-sm-table-cell'">{{ row.category }}</td>
          <td class="text-end maropay-rates__rate" :class="{ 'd-none d-sm-table-cell': order }">{{ row.rate }}</td>
          <td v-if="order" class="text-end maropay-rates__rate maropay-rates__kept">{{ row.kept }}</td>
          <td class="d-none d-sm-table-cell">
            <div class="d-flex align-center ga-2 flex-wrap">
              <MpStatusChip :status="row.status" type="method" size="sm" />
              <span v-if="row.note" class="maropay-rates__note">{{ row.note }}</span>
            </div>
          </td>
        </tr>
      </tbody>
    </v-table>
    <p class="maropay-rates__caption">{{ caption }}</p>
  </div>
</template>

<style scoped>
.maropay-rates__table {
  background: transparent;
}

.maropay-rates__method {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-8);
  font-weight: var(--mp-fontWeight-medium);
  white-space: nowrap;
}

/* A column more: a long method name breaks before the table runs past its card. */
.maropay-rates--order .maropay-rates__method {
  white-space: normal;
}

@media (max-width: 599.98px) {
  .maropay-rates__method {
    white-space: normal;
  }
}

.maropay-rates__rate {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.maropay-rates__kept {
  font-weight: var(--mp-fontWeight-semibold);
}

.maropay-rates__note {
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
}

.maropay-rates__caption {
  margin: var(--mp-space-12) 0 0;
  font-size: var(--mp-fontSize-12);
  line-height: var(--mp-lineHeight-normal);
  color: var(--on-surface-muted);
}
</style>
