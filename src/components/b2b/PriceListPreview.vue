<script setup lang="ts">
// What a price list does, as one sentence and the store's own products at its prices: the page's answer to "what will
// they pay?", beside the fields that decide it. Two tones, as in the widget builder: read only the ink and you have it.
import { computed } from 'vue'
import { breaksOf, itemFor } from '@/b2b/quantity'
import type { ItemPricing, ItemTerms } from '@/b2b/quantity'
import { parseDecimal, zero } from '@/maropay/money'
import { formatStorePrice } from '@/storefront/price'
import type { Product } from '@/stores/useCommerce'

const props = defineProps<{
  /** "25% off", "5% more", "Own prices for 2 products"; '' while no price is set. */
  deal: string
  store: string
  /** "contact list Business accounts, or 3 customers"; '' while nobody is chosen. */
  people: string
  /** "from Jan 1, 2026 to Dec 31, 2026"; '' without dates. */
  when: string
  /** Who does not get it on this plan; '' when everybody does. */
  waiting: string
  products: Product[]
  items: ItemPricing[]
  pct: number
  currency: string
  locale?: string
}>()

const SHOWN = 5
/** What was chosen is in ink, and the words that join it are muted. */
const says = computed(() => (!props.deal ? [{ text: 'Nobody pays less yet' }] : [
  { text: props.deal, ink: true },
  ...(props.store ? [{ text: 'at' }, { text: props.store, ink: true }] : []),
  { text: 'for' }, { text: props.people || 'nobody yet', ink: !!props.people },
  ...(props.when ? [{ text: props.when }] : []),
]))
const money = (price: string) => formatStorePrice(parseDecimal(price, props.currency) ?? zero(props.currency), props.locale)
const shown = computed(() => {
  const own = (id: number) => props.items.some(({ productId }) => productId === id)
  const some = [...props.products.filter(({ id }) => own(id)), ...props.products.filter(({ id }) => !own(id))].slice(0, SHOWN)
  return some.map((product) => {
    // A product whose prices are for one variant only is shown by that variant's.
    const item = itemFor(props.items, product.id) ?? props.items.find(({ productId }) => productId === product.id)
    const variant = product.detail?.variantsList.find(({ id }) => id === item?.variantId)
    const terms: ItemTerms = { usual: variant?.price || product.price, currency: props.currency, offers: [{ title: '', pct: props.pct, ...(item && { item }) }] }
    const [first, ...more] = breaksOf(terms)
    return { product, name: [product.name, variant?.title].filter(Boolean).join(', '), usual: terms.usual, first: first!, more: more.slice(0, 3) }
  })
})
const rest = computed(() => props.products.length - shown.value.length)
</script>

<template>
  <section class="deal" aria-labelledby="deal-says">
    <h2 id="deal-says" class="deal__says">
      <template v-for="(part, index) in says" :key="index">{{ index ? ' ' : '' }}<span :class="{ 'is-ink': 'ink' in part && part.ink }">{{ part.text }}</span></template>
    </h2>
    <p v-if="waiting" class="deal__waiting">{{ waiting }}</p>

    <template v-if="store && shown.length">
      <h3 class="deal__label">What they pay</h3>
      <ul class="deal__rows">
        <li v-for="row in shown" :key="row.product.id" class="deal__row">
          <v-avatar rounded="lg" size="40" color="surface-variant"><v-img v-if="row.product.imageUrls?.[0]" :src="row.product.imageUrls[0]" alt="" cover /><v-icon v-else size="18">package</v-icon></v-avatar>
          <span class="deal__name">{{ row.name }}</span>
          <span class="deal__price">
            <s v-if="row.first.price !== row.usual"><span class="d-sr-only">Usual price </span>{{ money(row.usual) }}</s>
            <strong>{{ money(row.first.price) }}</strong>
          </span>
          <span v-if="row.more.length || row.first.from > 1" class="deal__more">
            <span v-if="row.first.from > 1">from {{ row.first.from }}</span>
            <span v-for="step in row.more" :key="step.from">{{ step.from }}+ <b>{{ money(step.price) }}</b></span>
          </span>
        </li>
      </ul>
      <p v-if="rest > 0" class="deal__rest">and {{ rest.toLocaleString('en-US') }} more {{ rest === 1 ? 'product' : 'products' }}</p>
    </template>
    <p v-else class="deal__rest">{{ store ? 'This store has no products yet.' : 'Choose a sales channel to see its products at these prices.' }}</p>
  </section>
</template>

<style scoped lang="scss">
.deal {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.deal__says {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-20);
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.01em;
  text-wrap: pretty;

  .is-ink {
    color: var(--text-primary);
  }
}

.deal__waiting {
  margin: 0;
  color: var(--warn-ink);
  font-size: var(--mp-fontSize-13);
}

.deal__label {
  margin: 0;
  padding-top: var(--mp-space-16);
  border-top: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  font-size: var(--mp-fontSize-13);
  font-weight: 500;
}

.deal__rows {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  margin: 0;
  padding: 0;
  list-style: none;
}

.deal__row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  column-gap: var(--mp-space-12);
  font-size: var(--mp-fontSize-14);

  /* The picture stands beside both lines of a product with more prices. */
  .v-avatar {
    grid-row: span 2;
  }
}

.deal__name {
  overflow-wrap: anywhere;
}

.deal__price {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  column-gap: var(--mp-space-6);
  font-variant-numeric: tabular-nums;

  s {
    color: var(--text-muted);
  }

  strong {
    font-weight: 650;
  }
}

/* A product's other prices hang under its name. */
.deal__more {
  grid-column: 2 / -1;
  display: flex;
  flex-wrap: wrap;
  column-gap: var(--mp-space-12);
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
  font-variant-numeric: tabular-nums;

  b {
    color: var(--text-primary);
    font-weight: 500;
  }
}

.deal__rest {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}
</style>
