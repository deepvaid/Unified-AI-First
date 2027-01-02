<script setup lang="ts">
// The products of a price list that have prices of their own: each with its steps drawn and said, and one drawer to
// change them (ItemPricesDrawer). Everything else keeps the list's percentage. The page owns the list and saves it.
import { computed, ref } from 'vue'
import ItemPricesDrawer from './ItemPricesDrawer.vue'
import PriceSteps from './PriceSteps.vue'
import MpIllustration from '@/components/MpIllustration.vue'
import MpListRow from '@/components/MpListRow.vue'
import { breaksOf, itemKey, ruleBrief } from '@/b2b/quantity'
import type { ItemPricing, ItemTerms } from '@/b2b/quantity'
import { parseDecimal, zero } from '@/maropay/money'
import { formatStorePrice } from '@/storefront/price'
import type { Product } from '@/stores/useCommerce'

const items = defineModel<ItemPricing[]>({ required: true })
const props = defineProps<{
  /** What the price list's store sells. */
  products: Product[]
  /** The store, as it is named on the list; '' until one is chosen. */
  store: string
  /** What the list takes off everything else; under 0 when it adds. */
  pct: number
  currency: string
  locale?: string
}>()

const opened = ref(false)
const editing = ref<ItemPricing | null>(null)
function edit(item: ItemPricing | null) {
  editing.value = item
  opened.value = true
}
const save = (item: ItemPricing) => { items.value = items.value.some((one) => itemKey(one) === itemKey(item)) ? items.value.map((one) => (itemKey(one) === itemKey(item) ? item : one)) : [...items.value, item] }
const remove = (item: ItemPricing) => { items.value = items.value.filter((one) => itemKey(one) !== itemKey(item)) }

const money = (price: string) => formatStorePrice(parseDecimal(price, props.currency) ?? zero(props.currency), props.locale)
const rows = computed(() => items.value.map((item) => {
  const product = props.products.find(({ id }) => id === item.productId)
  const variant = product?.detail?.variantsList.find(({ id }) => id === item.variantId)
  const terms: ItemTerms = { usual: variant?.price || product?.price || '0.00', currency: props.currency, offers: [{ title: '', pct: props.pct, item }] }
  const steps = item.steps.length ? breaksOf(terms).map(({ from, price }) => `${from}+ ${money(price)}`) : []
  return {
    item, product, terms, key: itemKey(item),
    title: product ? [product.name, variant?.title].filter(Boolean).join(', ') : 'A product this store does not sell',
    facts: product ? [...steps, ruleBrief(item)].filter(Boolean) : ['Removed when you save'],
  }
}))
</script>

<template>
  <div class="items">
    <div v-if="!items.length" class="items__empty">
      <MpIllustration name="more-for-less" size="sm" plain />
      <div class="items__pitch">
        <strong>Sell more at a time</strong>
        <span>Set a lower price from 12 or from 48, or sell a product in packs. Everything else keeps the price above.</span>
        <v-btn variant="outlined" prepend-icon="plus" class="mt-2 align-self-start" :disabled="!store" @click="edit(null)">Add a product</v-btn>
        <span v-if="!store" class="items__first">Choose a sales channel first.</span>
      </div>
    </div>

    <template v-else>
      <div class="items__head">
        <h3 class="items__title">Prices by quantity and pack sizes ({{ items.length }})</h3>
        <v-btn variant="outlined" prepend-icon="plus" :disabled="!store" @click="edit(null)">Add a product</v-btn>
      </div>
      <ul class="items__rows">
        <li v-for="row in rows" :key="row.key">
          <MpListRow clickable :title="row.title" :aria-label="`Change the prices of ${row.title}`" @click="edit(row.item)">
            <template #lead>
              <v-avatar rounded="lg" size="40" color="surface-variant"><v-img v-if="row.product?.imageUrls?.[0]" :src="row.product.imageUrls[0]" alt="" cover /><v-icon v-else size="18">package</v-icon></v-avatar>
            </template>
            <template #subtitle><span class="items__facts"><span v-for="fact in row.facts" :key="fact">{{ fact }}</span></span></template>
            <template #trailing>
              <PriceSteps v-if="row.product && row.item.steps.length" :terms="row.terms" size="sm" class="items__drawing" />
              <v-icon size="18" aria-hidden="true">chevron-right</v-icon>
            </template>
          </MpListRow>
        </li>
      </ul>
    </template>

    <ItemPricesDrawer v-model="opened" :item="editing" :items="items" :products="products" :pct="pct" :currency="currency" :locale="locale" @save="save" @remove="remove" />
  </div>
</template>

<style scoped lang="scss">
.items {
  container-type: inline-size;
  border-top: 1px solid var(--border-subtle);
  padding-top: var(--mp-component-card-gap);
}

.items__empty {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-20);
}

.items__pitch {
  flex: 1 1 260px;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-4);
  font-size: var(--mp-fontSize-14);

  strong {
    font-size: var(--mp-fontSize-16);
    font-weight: 650;
  }

  span {
    max-width: 56ch;
    color: var(--text-muted);
  }
}

.items__first {
  font-size: var(--mp-fontSize-13);
}

.items__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-8) var(--mp-space-12);
  margin-bottom: var(--mp-space-8);
}

.items__title {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--mp-fontSize-13);
  font-weight: 500;
}

.items__rows {
  margin: 0;
  padding: 0;
  list-style: none;

  li + li {
    border-top: 1px solid var(--border-subtle);
  }
}

.items__facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--mp-space-12);
  font-variant-numeric: tabular-nums;
}

@container (max-width: #{$mp-layout-breakpointCompact}) {
  .items__drawing {
    display: none;
  }
}
</style>
