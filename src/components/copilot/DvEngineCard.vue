<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { engineProducts } from '@/davinci/engineProducts'
import { displayName } from '@/davinci/productMatch'
import { useAccountsStore } from '@/stores/useAccounts'
import { useMerchandisingStore, type EngineType } from '@/stores/useMerchandising'
import { localDateKey } from '@/utils/localDate'
import { productPicture } from '@/utils/productPicture'
import DvAnswerCard from './DvAnswerCard.vue'

/**
 * DvEngineCard: the shop's own products a recommendation engine would show, worked out from its orders and its
 * catalogue (src/davinci/engineProducts.ts), and the engine of that kind it runs already. A shop with nothing to
 * show gets no card: the advice is in the message.
 */
const props = defineProps<{
  /** The engine Da Vinci advises: popular, newest, trending, personalized, fbt or recent. */
  engine: string
  label: string
}>()

const TYPES: Record<string, EngineType> = {
  popular: 'popular_products', newest: 'newest_products', trending: 'new_trending',
  personalized: 'personalized', fbt: 'frequently_purchased_together', recent: 'recently_viewed',
}

/** The shop's own web store, whose products these are. */
const SHOP = 'retest-sales-notification'

const accounts = useAccountsStore()
const route = useRoute()
const records = useAccountRecords(() => String(route.params.accountId ?? accounts.activeId))
const merchandising = useMerchandisingStore()

/** The shared catalogue: a demo store sells its own products under its own rules. An account someone signed up for has only its own, and one without Commerce none. */
const listed = computed(() => !accounts.hasSubscription('commerce') ? [] : records.products.value.filter((product) => (records.own.value || !product.channelIds?.length) && product.publishStatus === 'Published'))
const picks = computed(() => engineProducts(props.engine, [...listed.value].sort((a, b) => a.id - b.id).map((product) => product.name), records.orders.value, localDateKey(new Date())))
const products = computed(() => picks.value.names.flatMap((name) => listed.value.find((product) => product.name === name) ?? []))

const meta = computed(() => {
  switch (props.engine) {
    case 'newest': return 'Your latest products'
    case 'trending': return 'Selling more than a month ago'
    case 'fbt': return `Bought with ${displayName(picks.value.beside ?? '')}`
    case 'popular': return 'Your most bought products, last 30 days'
    default: return 'First-time visitors see what sells most'
  }
})

const running = computed(() => records.own.value ? undefined : merchandising.engineList.find((engine) => engine.channelId === SHOP && engine.type === TYPES[props.engine] && engine.status === 'active')?.name)
</script>

<template>
  <DvAnswerCard v-if="products.length" :title="label" :meta="meta">
    <ul class="engine-card__row">
      <li v-for="product in products" :key="product.id" class="engine-card__product">
        <img v-if="productPicture(product)" :src="productPicture(product)" alt="" class="engine-card__picture">
        <span v-else class="engine-card__picture engine-card__picture--none" aria-hidden="true"><v-icon size="20">image</v-icon></span>
        <span class="engine-card__name">{{ displayName(product.name) }}</span>
      </li>
    </ul>
    <p v-if="running" class="engine-card__running">You already run one: {{ running }}.</p>
  </DvAnswerCard>
</template>

<style scoped>
/* One row: as many as fit, the rest are left off. */
.engine-card__row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(var(--mp-space-64), 1fr));
  grid-auto-rows: 0;
  grid-template-rows: auto;
  column-gap: var(--mp-space-12);
  overflow: hidden;
  margin: 0;
  padding: 0;
  list-style: none;
}

.engine-card__product {
  min-width: 0;
}

.engine-card__picture {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  border-radius: var(--mp-radius-8);
  object-fit: cover;
}

.engine-card__picture--none {
  display: grid;
  place-items: center;
  background: var(--surface-secondary);
  color: var(--on-surface-muted);
}

.engine-card__name {
  display: -webkit-box;
  overflow: hidden;
  margin-top: var(--mp-space-6);
  font-size: var(--mp-fontSize-12);
  line-height: var(--mp-lineHeight-snug);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.engine-card__running {
  margin: var(--mp-space-12) 0 0;
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
}
</style>
