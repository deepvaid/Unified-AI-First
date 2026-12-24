<script setup lang="ts">
import { computed } from 'vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MaropayMethodMark from './MaropayMethodMark.vue'
import { markFor } from '@/maropay/methodMarks'
import { METHOD_CATEGORY_LABELS, METHOD_STATUS_LABELS } from '@/maropay/model'
import type { MethodCategory, PaymentMethodCatalogEntry } from '@/maropay/model'

// Rates by payment method, grouped by category. The sample is illustrative —
// the business's applicable rates are shown again before terms are accepted.

const props = withDefaults(defineProps<{
  methods: PaymentMethodCatalogEntry[]
  /** Hide methods this account can't use. */
  hideUnavailable?: boolean
  /** Line under the table; the default suits screens shown before the terms are accepted. */
  caption?: string
}>(), {
  hideUnavailable: false,
  caption: 'Illustrative rates. The rates that apply to your business are shown before you accept the terms. No additional Maropay fee.',
})

const ORDER: MethodCategory[] = ['cards', 'wallets', 'bnpl', 'local']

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
        status: METHOD_STATUS_LABELS[m.availability],
        note: m.availability === 'unavailable' ? m.reviewNote : m.availability === 'setup_required' ? 'Needs a short review first' : null,
      })),
  ),
)
</script>

<template>
  <div class="maropay-rates">
    <v-table density="compact" class="maropay-rates__table">
      <thead>
        <tr>
          <th scope="col">Method</th>
          <th scope="col" class="d-none d-sm-table-cell">Type</th>
          <th scope="col" class="text-end">Rate</th>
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
              <div class="maropay-rates__note">{{ row.category }}</div>
              <MpStatusChip :status="row.status" type="method" size="sm" />
              <div v-if="row.note" class="maropay-rates__note">{{ row.note }}</div>
            </div>
          </td>
          <td class="d-none d-sm-table-cell text-medium-emphasis">{{ row.category }}</td>
          <td class="text-end maropay-rates__rate">{{ row.rate }}</td>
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

@media (max-width: 599.98px) {
  .maropay-rates__method {
    white-space: normal;
  }
}

.maropay-rates__rate {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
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
