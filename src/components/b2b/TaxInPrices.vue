<script setup lang="ts">
// What a shopper and a business buyer of this store each see: one product at its price, and the same product
// at checkout. The choice is one switch; the two cards are the answer to "what does it do?".
import { computed } from 'vue'
import { lessPercent } from '@/b2b/quantity'
import { exTax, taxAdded, taxAmount, taxLabel, taxLine, taxName, withoutTax as less } from '@/b2b/tax'
import type { StoreTax } from '@/b2b/tax'
import { add, parseDecimal, toDecimal, zero } from '@/maropay/money'
import type { Money } from '@/maropay/money'
import { formatStorePrice } from '@/storefront/price'
import MpFormField from '@/components/MpFormField.vue'

const props = defineProps<{
  /** The store's tax; absent when it charges none. */
  tax?: StoreTax
  /** A product it sells, as the example; `price` as the store writes it. */
  product?: { name: string; image?: string; price: string }
  /** What the business buyers' group pays less, in percent. */
  pct: number
  currency: string
  locale?: string
  /** An approved buyer to open the store as; absent while it has none. */
  buyer?: string
}>()
const without = defineModel<boolean>({ required: true })
defineEmits<{ change: []; open: [as: 'shopper' | 'buyer'] }>()

const name = computed(() => (props.tax ? taxName(props.tax) : ''))
const says = computed(() => (!props.tax ? [{ text: 'This store' }, { text: 'charges no tax', ink: true }] : [
  { text: taxLabel({ ...props.tax, amount: '0.00' }), ink: true },
  { text: props.tax.included ? 'is in this store’s prices' : 'is added at checkout, so no price in this store has it in it' },
]))

const format = (amount: Money) => formatStorePrice(amount, props.locale)
const views = computed(() => {
  const { tax, product, currency } = props
  const price = product && parseDecimal(product.price, currency)
  if (!tax?.included || !price) return []
  const view = (as: 'shopper' | 'buyer', title: string, from: Money, pct: number, out: boolean) => {
    const unit = parseDecimal(lessPercent(toDecimal(from), pct, currency), currency) ?? zero(currency)
    const line = taxLine(unit, tax, undefined, out)!
    return { as, title, unit, usual: pct ? format(from) : '', out, line, total: add(unit, taxAdded(line, currency)) }
  }
  return [
    view('shopper', 'A shopper', price, 0, false),
    view('buyer', 'A business buyer', without.value ? less(price, tax.ratePct) : price, props.pct, without.value),
  ]
})
</script>

<template>
  <div class="tip">
    <div class="tip__head">
      <p class="tip__says"><template v-for="(part, index) in says" :key="index">{{ index ? ' ' : '' }}<span :class="{ 'is-ink': 'ink' in part && part.ink }">{{ part.text }}</span></template></p>
      <v-btn variant="text" @click="$emit('change')">{{ tax ? 'Change' : 'Set up tax' }}</v-btn>
    </div>

    <template v-if="tax?.included">
      <MpFormField label="Business buyers see prices">
        <template #default="{ labelId }">
          <v-radio-group v-model="without" :aria-labelledby="labelId" hide-details>
            <v-radio :value="true" :label="`Without ${name}`" />
            <v-radio :value="false" :label="`With ${name}, like every shopper`" />
          </v-radio-group>
        </template>
      </MpFormField>

      <ul v-if="product" class="tip__views">
        <li v-for="view in views" :key="view.as" class="tip__view">
          <h3 class="tip__who">{{ view.title }}</h3>
          <div class="tip__product">
            <v-avatar rounded="lg" size="56" color="surface-variant"><v-img v-if="product.image" :src="product.image" alt="" cover /><v-icon v-else size="24">package</v-icon></v-avatar>
            <div>
              <p class="tip__name">{{ product.name }}</p>
              <p class="tip__price">{{ format(view.unit) }}<s v-if="view.usual"><span class="d-sr-only">Usual price </span>{{ view.usual }}</s><span v-if="view.out">{{ exTax(tax) }}</span></p>
            </div>
          </div>
          <dl class="tip__sums">
            <div><dt>Subtotal{{ view.out ? `, ${exTax(tax)}` : '' }}</dt><dd>{{ format(view.unit) }}</dd></div>
            <div v-if="!view.line.included"><dt>{{ taxLabel(view.line) }}</dt><dd>{{ format(taxAmount(view.line, currency)) }}</dd></div>
            <div class="tip__total"><dt>Total</dt><dd>{{ format(view.total) }}</dd></div>
          </dl>
          <p class="tip__note">{{ view.line.included ? `Includes ${format(taxAmount(view.line, currency))} ${tax.label}.` : `${tax.label} has its own line at checkout.` }}</p>
          <v-btn v-if="view.as === 'shopper' || buyer" variant="outlined" append-icon="arrow-right" class="align-self-start mt-auto" @click="$emit('open', view.as)">{{ view.as === 'shopper' ? 'Open the store as a shopper' : `Open it as ${buyer}` }}</v-btn>
        </li>
      </ul>
    </template>
  </div>
</template>

<style scoped>
.tip {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
  container-type: inline-size;
}

.tip__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-8) var(--mp-space-16);
}

.tip__says {
  flex: 1 1 0;
  min-width: var(--mp-component-pageHeader-titleMinWidth);
  margin: 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-20);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-snug);
  text-wrap: balance;
}

.tip__says .is-ink {
  color: var(--on-surface);
}

.tip__views {
  display: grid;
  gap: var(--mp-space-16);
  margin: 0;
  padding: 0;
  list-style: none;
}

@container (min-width: 560px) {
  .tip__views {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.tip__view {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
  padding: var(--mp-component-card-padding);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-radius-12);
}

.tip__who,
.tip__name,
.tip__price,
.tip__note {
  margin: 0;
}

.tip__who {
  color: var(--text-secondary);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
}

.tip__product {
  display: flex;
  align-items: center;
  gap: var(--mp-space-12);
}

.tip__name {
  font-size: var(--mp-fontSize-14);
}

.tip__price {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--mp-space-8);
  font-size: var(--mp-fontSize-24);
  font-weight: var(--mp-fontWeight-semibold);
  font-variant-numeric: tabular-nums;
}

.tip__price s,
.tip__price span,
.tip__note {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-regular);
}

.tip__sums {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  margin: 0;
  font-size: var(--mp-fontSize-14);
  font-variant-numeric: tabular-nums;
}

.tip__sums > div {
  display: flex;
  justify-content: space-between;
  gap: var(--mp-space-16);
}

.tip__sums dt {
  color: var(--on-surface-muted);
}

.tip__sums dd {
  margin: 0;
}

.tip__sums .tip__total {
  padding-top: var(--mp-space-8);
  border-top: 1px solid var(--border-default);
  font-weight: var(--mp-fontWeight-semibold);
}

.tip__total dt {
  color: var(--on-surface);
}
</style>
