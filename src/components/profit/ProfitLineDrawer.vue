<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import { BUSINESS } from '@/business/profile'
import type { ProfitInputs } from '@/profit/inputs'
import { FALLBACK_COST_SHARE, type LineKey, type Statement } from '@/profit/statement'
import { formatCurrency, formatCurrencyCents } from '@/utils/formatCurrency'

/**
 * ProfitLineDrawer — one line of the Profit statement, opened from its button: how the figure was
 * worked out, and for the lines a merchant can improve (the shipping estimate, the tax rate) the one
 * input that does it. Operating costs are not here: they have their own card beside the statement.
 */
const props = defineProps<{
  /** The line to show, or null when the drawer is closed. */
  line: LineKey | null
  statement: Statement
  inputs: ProfitInputs
  /** Whose statement: "Whole business", "Amazon". */
  scope: string
  /** A route to Sales Summary and to Products, for the lines that point there. */
  salesSummaryTo: object
  productsTo: object
}>()

const emit = defineEmits<{
  close: []
  /** The merchant's own cost of sending an order, or null to go back to the estimate. */
  setShipping: [perOrder: number | null]
  /** The tax rate on profit in percent, or null to clear it. */
  setTax: [ratePct: number | null]
}>()

const TITLES: Partial<Record<LineKey, string>> = {
  revenue: 'Net revenue',
  cogs: 'Cost of goods',
  paymentFees: 'Payment fees',
  marketplaceFees: 'Marketplace fees',
  shipping: 'Shipping and packaging',
  marketing: 'Marketing',
  tax: 'Tax',
}

// The line stays on screen while the drawer slides shut.
const shown = ref<LineKey>('revenue')
const shippingDraft = ref('')
const taxDraft = ref('')
watch(() => props.line, (line) => {
  if (!line) return
  shown.value = line
  shippingDraft.value = props.inputs.shippingCostPerOrder === null ? '' : String(props.inputs.shippingCostPerOrder)
  taxDraft.value = props.inputs.taxRatePct === null ? '' : String(props.inputs.taxRatePct)
}, { immediate: true })

const detail = computed(() => props.statement.detail)
/** Nothing sold has a cost price, so there is no average to estimate from. */
const noCostPrices = computed(() => !detail.value.cogs.known && detail.value.cogs.ratio === FALLBACK_COST_SHARE)
const cents = formatCurrencyCents
const dollars = (amount: number) => formatCurrency(Math.round(amount))
const percent = (share: number) => `${(share * 100).toFixed(share * 100 >= 10 ? 0 : 1)}%`

/** A typed amount: "9.20", "9,2" is not one. Null when it cannot be read. */
function numberOf(typed: string, max: number): number | null {
  const tidy = typed.replace(/[\s$%]/g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(tidy)) return null
  const amount = Number(tidy)
  return amount <= max ? amount : null
}
const shippingAmount = computed(() => numberOf(shippingDraft.value, 1_000))
const taxRate = computed(() => numberOf(taxDraft.value, 100))
const shippingError = computed(() => (shippingDraft.value.trim() && shippingAmount.value === null ? 'Enter a cost in dollars, like 9.20.' : undefined))
const taxError = computed(() => (taxDraft.value.trim() && taxRate.value === null ? 'Enter a rate between 0 and 100.' : undefined))

function saveShipping() {
  if (shippingAmount.value === null) return
  emit('setShipping', shippingAmount.value)
  emit('close')
}
function saveTax() {
  if (taxRate.value === null) return
  emit('setTax', taxRate.value)
  emit('close')
}
</script>

<template>
  <MpDrawerWrapper
    :model-value="line !== null"
    :title="TITLES[shown] ?? ''"
    :subtitle="`${scope} · how this figure is worked out`"
    size="md"
    @update:model-value="(open: boolean) => { if (!open) emit('close') }"
  >
    <!-- Net revenue: from the sales on Sales Summary to what was kept. -->
    <template v-if="shown === 'revenue'">
      <dl class="mp-label-value mp-label-value--inline">
        <dt>Sales</dt>
        <dd class="num">{{ dollars(detail.revenue.booked) }}</dd>
        <dt>Cancelled, refunded or unpaid</dt>
        <dd class="num">−{{ dollars(detail.revenue.notKept) }}</dd>
        <dt>Sales tax passed on</dt>
        <dd class="num">−{{ dollars(detail.revenue.tax) }}</dd>
        <dt>Net revenue</dt>
        <dd class="num font-weight-bold">{{ dollars(detail.revenue.net) }}</dd>
      </dl>
      <p class="profit-line__note">
        Sales is the total of every order in the period, {{ (detail.revenue.orders + detail.revenue.ordersNotKept).toLocaleString() }} of them: the figure
        <router-link :to="salesSummaryTo" class="mp-link">Sales Summary</router-link> shows. {{ detail.revenue.ordersNotKept.toLocaleString() }} were cancelled,
        refunded or are still unpaid, and the stores’ totals include sales tax, which is not the business’s to keep.
      </p>
    </template>

    <!-- Cost of goods: cost prices, and an estimate where a product has none. -->
    <template v-else-if="shown === 'cogs'">
      <dl class="mp-label-value mp-label-value--inline">
        <dt>From cost prices</dt>
        <dd class="num">{{ dollars(detail.cogs.known) }}</dd>
        <dt>Estimated</dt>
        <dd class="num">{{ dollars(detail.cogs.estimated) }}</dd>
        <dt>Cost of goods</dt>
        <dd class="num font-weight-bold">{{ dollars(detail.cogs.known + detail.cogs.estimated) }}</dd>
      </dl>
      <p v-if="Math.round(detail.cogs.refunded)" class="profit-line__note">Includes {{ dollars(detail.cogs.refunded) }} for refunded orders whose goods did not go back into stock.</p>
      <template v-if="detail.cogs.missing.length">
        <MpAlert tone="warning" live="off" title="Some products have no cost price">
          <template v-if="noCostPrices">Until one has, the cost is estimated at {{ percent(detail.cogs.ratio) }} of the selling price.</template>
          <template v-else>
            {{ percent(detail.cogs.coverage) }} of what was sold has a cost price behind it. The rest is estimated at
            {{ percent(detail.cogs.ratio) }} of the selling price, the average for the products that do have one.
          </template>
          <template #actions>
            <v-btn variant="text" size="small" :to="productsTo">Open Products</v-btn>
          </template>
        </MpAlert>
        <v-table density="compact" class="profit-line__table">
          <caption class="d-sr-only">Products sold without a cost price</caption>
          <thead>
            <tr><th scope="col">Sold without a cost price</th><th scope="col" class="text-end">Sold for</th></tr>
          </thead>
          <tbody>
            <tr v-for="product in detail.cogs.missing.slice(0, 10)" :key="product.label">
              <td>{{ product.label }}</td>
              <td class="text-end num">{{ dollars(product.revenue) }}</td>
            </tr>
          </tbody>
        </v-table>
        <p v-if="detail.cogs.missing.length > 10" class="profit-line__note">And {{ detail.cogs.missing.length - 10 }} more.</p>
      </template>
      <p v-else-if="detail.cogs.estimated" class="profit-line__note">Every product kept as a sale has a cost price. The estimate is for refunded products without one.</p>
      <p v-else class="profit-line__note">Every product sold in this period has a cost price.</p>
    </template>

    <!-- Payment fees: the gateway's rate on each payment. -->
    <template v-else-if="shown === 'paymentFees'">
      <v-table density="compact" class="profit-line__table profit-line__table--dense">
        <caption class="d-sr-only">Payment fees by how the sale was paid</caption>
        <thead>
          <tr>
            <th scope="col">Paid by</th><th scope="col">Rate</th><th scope="col" class="text-end">Payments</th>
            <th scope="col" class="text-end">Charged</th><th scope="col" class="text-end">Fee</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="group in detail.paymentFees" :key="group.label">
            <td>{{ group.label }}</td>
            <td class="num">{{ group.rate }}</td>
            <td class="text-end num">{{ group.payments.toLocaleString() }}</td>
            <td class="text-end num">{{ dollars(group.charged) }}</td>
            <td class="text-end num">{{ dollars(group.fee) }}</td>
          </tr>
        </tbody>
      </v-table>
      <p class="profit-line__note">
        The payment gateway’s rate, applied to each payment. The fee isn’t returned when an order is refunded. A sale on a marketplace is paid to the marketplace, which keeps its own fee instead.
      </p>
    </template>

    <!-- Marketplace fees: what each marketplace keeps of a sale. -->
    <template v-else-if="shown === 'marketplaceFees'">
      <v-table density="compact" class="profit-line__table">
        <caption class="d-sr-only">Selling fees by marketplace</caption>
        <thead>
          <tr><th scope="col">Marketplace</th><th scope="col" class="text-end">Sold</th><th scope="col" class="text-end">Selling fee</th><th scope="col" class="text-end">Fee</th></tr>
        </thead>
        <tbody>
          <tr v-for="row in detail.marketplaceFees" :key="row.channel">
            <td>{{ row.channel }}</td>
            <td class="text-end num">{{ dollars(row.sales) }}</td>
            <td class="text-end num">{{ percent(row.rate) }}</td>
            <td class="text-end num">{{ dollars(row.fee) }}</td>
          </tr>
        </tbody>
      </v-table>
      <p class="profit-line__note">What each marketplace keeps of a sale made there, payment included.</p>
    </template>

    <!-- Shipping and packaging: a cost per order sent, the merchant's own if they give it. -->
    <template v-else-if="shown === 'shipping'">
      <dl class="mp-label-value mp-label-value--inline">
        <dt>Orders sent</dt>
        <dd class="num">{{ detail.shipping.orders.toLocaleString() }}</dd>
        <dt>Cost per order</dt>
        <dd class="num">{{ cents(detail.shipping.perOrder) }} {{ detail.shipping.estimated ? '(estimate)' : '(yours)' }}</dd>
        <dt>Shipping and packaging</dt>
        <dd class="num font-weight-bold">{{ dollars(detail.shipping.orders * detail.shipping.perOrder) }}</dd>
      </dl>
      <form id="profit-shipping-form" novalidate @submit.prevent="saveShipping">
        <v-text-field
          v-model="shippingDraft"
          label="Your cost to send one order"
          :placeholder="`e.g. ${BUSINESS.shippingCostPerOrder.toFixed(2)}`"
          prefix="$"
          inputmode="decimal"
          autocomplete="off"
          hint="The label and the box together, on average."
          persistent-hint
          :error-messages="shippingError"
        />
      </form>
    </template>

    <!-- Marketing: ad spend, by the part of each source's sales that came here. -->
    <template v-else-if="shown === 'marketing'">
      <v-table density="compact" class="profit-line__table">
        <caption class="d-sr-only">Ad spend by source</caption>
        <thead>
          <tr><th scope="col">Ad source</th><th scope="col" class="text-end">Share of its sales here</th><th scope="col" class="text-end">Spend</th></tr>
        </thead>
        <tbody>
          <tr v-for="row in detail.marketing" :key="row.source">
            <td>{{ row.source }}</td>
            <td class="text-end num">{{ percent(row.share) }}</td>
            <td class="text-end num">{{ dollars(row.spend) }}</td>
          </tr>
        </tbody>
      </v-table>
      <p class="profit-line__note">
        What the connected ad accounts spent in the period. A sales channel or store carries the part of each source’s spend that matches its part of the
        sales that source brought.
      </p>
    </template>

    <!-- Tax: a rate on what is left after operating costs. -->
    <template v-else-if="shown === 'tax'">
      <p class="profit-line__note">
        Tax is worked out on contribution profit less operating costs. A period that ends in a loss is not taxed.
      </p>
      <form id="profit-tax-form" novalidate @submit.prevent="saveTax">
        <v-text-field
          v-model="taxDraft"
          label="Tax rate on profit"
          placeholder="e.g. 25"
          suffix="%"
          inputmode="decimal"
          autocomplete="off"
          :error-messages="taxError"
        />
      </form>
    </template>

    <template v-if="shown === 'shipping' && inputs.shippingCostPerOrder !== null" #footerStart>
      <v-btn variant="text" @click="emit('setShipping', null); emit('close')">Use the estimate</v-btn>
    </template>
    <template v-else-if="shown === 'tax' && inputs.taxRatePct !== null" #footerStart>
      <v-btn variant="text" @click="emit('setTax', null); emit('close')">Clear</v-btn>
    </template>

    <template #footer>
      <v-btn variant="text" @click="emit('close')">{{ shown === 'shipping' || shown === 'tax' ? 'Cancel' : 'Close' }}</v-btn>
      <v-btn v-if="shown === 'shipping'" type="submit" form="profit-shipping-form" color="primary" variant="flat" :disabled="shippingAmount === null">Save</v-btn>
      <v-btn v-else-if="shown === 'tax'" type="submit" form="profit-tax-form" color="primary" variant="flat" :disabled="taxRate === null">Save</v-btn>
    </template>
  </MpDrawerWrapper>
</template>

<style scoped>
.profit-line__note {
  margin: 0;
  font-size: var(--mp-fontSize-13);
  line-height: 1.5;
  color: var(--on-surface-muted);
}

.profit-line__table {
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-input-radius);
}

/* Five columns in a drawer: figures stay on one line and the inner cells take the
   compact inset, so the payment method's name keeps room to read. */
.profit-line__table--dense .num {
  white-space: nowrap;
}

.profit-line__table--dense :is(th, td) {
  padding-inline: var(--mp-component-table-cellPaddingInlineCompact) !important;
}

.profit-line__table--dense :is(th, td):first-child {
  padding-inline-start: var(--mp-component-table-cellPaddingInline) !important;
}

.profit-line__table--dense :is(th, td):last-child {
  padding-inline-end: var(--mp-component-table-cellPaddingInline) !important;
}
</style>
