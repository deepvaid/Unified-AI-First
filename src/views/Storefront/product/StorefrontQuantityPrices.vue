<script setup lang="ts">
// What one costs by how many are bought, on a product page: a tile for each price, the one the shopper is at marked, and
// a tap buys from that many. Under them, how the product is sold ("Packs of 12"). Only where a price list has prices by
// quantity or pack sizes for this shopper (`terms`, src/b2b/quantity.ts).
import { computed } from 'vue'
import { breaksOf, percentUnder, soldIn } from '@/b2b/quantity'
import type { ItemTerms } from '@/b2b/quantity'
import { parseDecimal, zero } from '@/maropay/money'
import type { Money } from '@/maropay/money'

const props = defineProps<{
  terms: ItemTerms
  /** How many the shopper has chosen. */
  qty: number
  /** The store's way of writing an amount. */
  formatMoney: (amount: Money) => string
}>()
const emit = defineEmits<{ pick: [from: number] }>()

const steps = computed(() => breaksOf(props.terms).map(({ from, price }) => ({
  from, money: props.formatMoney(parseDecimal(price, props.terms.currency) ?? zero(props.terms.currency)), under: percentUnder(price, props.terms.usual),
})))
const at = computed(() => steps.value.reduce((found, { from }, index) => (from <= props.qty ? index : found), 0))
const packs = computed(() => soldIn(props.terms))
</script>

<template>
  <div v-if="steps.length > 1 || packs" class="sf-qp">
    <div v-if="steps.length > 1" class="sf-qp__tiles" role="group" aria-label="Price by quantity">
      <button
        v-for="(step, index) in steps"
        :key="step.from"
        type="button"
        class="sf-qp__tile"
        :class="{ 'is-now': index === at }"
        :aria-pressed="index === at"
        @click="emit('pick', step.from)"
      >
        <span class="sf-qp__from">{{ step.from }}<span aria-hidden="true">+</span><span class="sf-qp__sr"> or more</span></span>
        <span class="sf-qp__price">{{ step.money }}<span class="sf-qp__sr"> each</span></span>
        <span v-if="step.under > 0" class="sf-qp__under">{{ step.under }}% off</span>
      </button>
    </div>
    <p v-if="packs" class="sf-qp__packs"><v-icon size="16" aria-hidden="true">package</v-icon>{{ packs }}</p>
  </div>
</template>

<style scoped>
.sf-qp {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
}

.sf-qp__tiles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(88px, 1fr));
  gap: var(--mp-space-8);
}

.sf-qp__tile {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-height: var(--mp-component-control-touchTarget);
  padding: var(--mp-space-8) var(--mp-space-12);
  border: 1px solid var(--sf-border, #d9d5ce);
  border-radius: var(--sf-radius, 4px);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}

.sf-qp__tile:hover {
  border-color: currentColor;
}

/* Drawn inside the tile's own edge, so nothing moves when another price is reached. */
.sf-qp__tile.is-now {
  border-color: currentColor;
  box-shadow: inset 0 0 0 1px currentColor;
}

.sf-qp__from,
.sf-qp__under {
  color: var(--sf-muted, #5f5f5f);
  font-size: var(--mp-fontSize-13);
}

.sf-qp__price {
  font-size: var(--mp-fontSize-16);
  font-weight: 600;
}

.sf-qp__packs {
  display: flex;
  align-items: center;
  gap: var(--mp-space-6);
  margin: 0;
  color: var(--sf-muted, #5f5f5f);
  font-size: var(--mp-fontSize-14);
}

.sf-qp__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
