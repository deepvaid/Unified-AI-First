<script setup lang="ts">
// One product on an order staff take for a company: how many, at the company's own price, which can be set by hand for
// this order. It says where the price comes from, what would make it cheaper, and why it cannot be ordered as it is.
// The rules are in src/b2b/staffOrder.ts; the page owns the line.
import { computed, nextTick, ref } from 'vue'
import type { StaffPrice } from '@/b2b/staffOrder'
import { soldIn } from '@/b2b/quantity'
import type { ItemTerms } from '@/b2b/quantity'
import { parseDecimal, zero } from '@/maropay/money'
import type { Money } from '@/maropay/money'

const qty = defineModel<number | string>('qty', { required: true })
/** The price set by hand; undefined for the company's own. */
const priceSet = defineModel<string | undefined>('priceSet')
const props = defineProps<{
  name: string
  /** "Front"; '' for a product without a choice. */
  option: string
  sku: string
  image?: string
  price: StaffPrice
  terms: ItemTerms | null
  currency: string
  prefix?: string
  suffix?: string
  /** What else stops it: not enough in stock. */
  problem: string
  format: (amount: Money) => string
}>()
const emit = defineEmits<{ remove: [] }>()

const title = computed(() => [props.name, props.option].filter(Boolean).join(', '))
const money = (price: string) => props.format(parseDecimal(price, props.currency) ?? zero(props.currency))
const facts = computed(() => {
  const { now, usual, own, changed } = props.price
  if (changed) return [`Set by hand. Their price is ${money(own)}.`]
  const list = now && `${now.offer.title}${now.from && now.from > 1 ? `, from ${now.from}` : ''}`
  return [list || 'The store’s price', now && Number(own) < Number(usual) ? `usually ${money(usual)}` : '', props.terms ? soldIn(props.terms) : ''].filter(Boolean)
})

const editing = ref(false)
const field = ref<{ focus: () => void; $el: HTMLElement }>()
const opener = ref<{ $el: HTMLElement }>()
async function edit() {
  priceSet.value = props.price.unit
  editing.value = true
  await nextTick()
  field.value?.focus()
  field.value?.$el.querySelector('input')?.select()
}
/** The company's own price typed again, or nothing at all, is no price of its own. */
async function close(keep: boolean) {
  if (!editing.value) return
  editing.value = false
  if (!keep || !priceSet.value?.trim() || Number(priceSet.value) === Number(props.price.own)) priceSet.value = undefined
  await nextTick()
  opener.value?.$el.focus()
}
</script>

<template>
  <div class="line">
    <v-avatar rounded="lg" size="40" color="surface-variant" class="line__image"><v-img v-if="image" :src="image" alt="" cover /><v-icon v-else size="18">package</v-icon></v-avatar>
    <div class="line__what">
      <span class="line__name">{{ title }}</span>
      <span class="line__facts"><span>{{ sku }}</span><span v-for="fact in facts" :key="fact" :class="{ 'line__set': price.changed }">{{ fact }}</span></span>
      <span v-if="price.problem || problem" class="line__problem" role="status">{{ price.problem || problem }}</span>
      <button v-else-if="price.cheaper" type="button" class="line__cheaper" @click="qty = price.cheaper.from">{{ price.cheaper.from }} would cost {{ money(price.cheaper.price) }} each</button>
    </div>
    <v-text-field v-model="qty" type="number" min="1" inputmode="numeric" :aria-label="`Quantity of ${title}`" :error="!!(price.problem || problem)" hide-details class="line__qty" />
    <v-text-field
      v-if="editing"
      ref="field"
      v-model="priceSet"
      inputmode="decimal"
      :prefix="prefix"
      :suffix="suffix"
      :aria-label="`Price for one of ${title}`"
      hide-details
      class="line__price"
      @blur="close(true)"
      @keydown.enter.prevent="close(true)"
      @keydown.esc.stop.prevent="close(false)"
    />
    <div v-else class="line__price line__price--said">
      <v-btn ref="opener" variant="text" append-icon="pencil" size="small" :aria-label="`${money(price.unit)} for one of ${title}. Change the price`" @click="edit">{{ money(price.unit) }}</v-btn>
      <button v-if="price.changed" type="button" class="line__cheaper" @click="priceSet = undefined">Use their price</button>
    </div>
    <strong class="line__total">{{ format(price.total) }}</strong>
    <v-btn icon="x" variant="text" density="comfortable" :aria-label="`Remove ${title}`" class="line__remove" @click="emit('remove')" />
  </div>
</template>

<style scoped lang="scss">
.line {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) var(--mp-space-80) 112px minmax(var(--mp-space-80), auto) auto;
  align-items: center;
  column-gap: var(--mp-space-12);
  padding-block: var(--mp-space-12);
}

.line__what {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
}

.line__name {
  color: var(--text-primary);
  font-size: var(--mp-fontSize-14);
  font-weight: 500;
  overflow-wrap: anywhere;
}

.line__facts {
  display: flex;
  flex-wrap: wrap;
  column-gap: var(--mp-space-12);
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
  font-variant-numeric: tabular-nums;
}

.line__set {
  color: var(--warn-ink);
}

.line__problem {
  color: var(--neg-ink);
  font-size: var(--mp-fontSize-13);
}

.line__cheaper {
  padding: 0;
  border: 0;
  background: none;
  color: var(--accent-default);
  font: inherit;
  font-size: var(--mp-fontSize-13);
  text-align: left;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
}

.line__price--said {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  font-variant-numeric: tabular-nums;
}

.line__total {
  font-size: var(--mp-fontSize-14);
  font-weight: 650;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

/* By the width of the list it is in: the numbers go under the name. */
@container (max-width: #{$mp-layout-breakpointCompact}) {
  .line {
    grid-template-columns: auto var(--mp-space-64) minmax(0, 1fr) auto auto;
    row-gap: var(--mp-space-8);
  }

  .line__what {
    grid-column: 2 / 5;
  }

  .line__remove {
    grid-area: 1 / 5;
  }

  .line__qty {
    grid-area: 2 / 2;
  }

  .line__price {
    grid-area: 2 / 3;
  }

  .line__price--said {
    align-items: flex-start;

    :deep(.v-btn) {
      padding-inline: 0;
    }
  }

  .line__total {
    grid-area: 2 / 4 / auto / span 2;
  }
}
</style>
