<script setup lang="ts">
import { computed, inject } from 'vue'
import { priceNameOf, retailPriceFor } from '@/b2b/pricing'
import type { TradePriced } from '@/b2b/pricing'
import { soldIn } from '@/b2b/quantity'
import { parseDecimal } from '@/maropay/money'
import type { Product } from '@/stores/useCommerce'
import { plansOfferedTo } from './storefrontTrade'
import { purchaseOptionsSettings } from '@/storefront/themeSections'
import { hasPriceRange, lowestPrice } from '@/storefront/catalog'
import { cardClaimBadges, kitContentsLine, kitSaving } from '@/storefront/productContent'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontClaimBadges from './StorefrontClaimBadges.vue'
import StorefrontRating from './StorefrontRating.vue'
import { STOREFRONT } from './storefrontContext'
import { CATEGORY_ICONS, inStock, priceOf, productHandle } from './storefrontCatalog'

// A product in a grid (home, collections, "You may also like"). A product with
// pictures shows its first, and its second while the card is hovered or focused;
// one whose variants differ in price shows the lowest after "From". Products
// without either look as they always did. An approved trade buyer's products come
// at their trade price (storefrontProducts): the card says "Trade price" and
// strikes the usual price through.
//
// A product with a rating shows its stars under its name, and one with claim badges
// shows its first two under the card. The badges link to the store's Quality and
// testing page, so they sit beside the card's link, not in it; without badges the
// wrapper around the two is no box at all (display: contents) and the card is the
// grid's item as before. A kit (a product with components) says what it includes
// under its name and, when its parts cost more one by one, what it saves.
// On a store that shows prices to approved trade buyers only, everyone else gets the
// card without its price or saving (storefront.trade.pricesShown).
// A product on a subscription plan says "Subscribe available" when the store's theme asks
// for that (its purchase options block).

const props = defineProps<{ product: Product }>()
const storefront = inject(STOREFRONT)!
const pricesShown = computed(() => storefront.trade.pricesShown.value)
const priceRange = computed(() => hasPriceRange(props.product))
const money = (decimal: string) => {
  const currency = storefront.currency.value
  return storefront.formatMoney(parseDecimal(decimal, currency) ?? priceOf(props.product, currency))
}
const price = computed(() => money(lowestPrice(props.product)))
/** The usual price, when the card shows a trade price. */
const usual = computed(() => {
  const retail = retailPriceFor(props.product, lowestPrice(props.product))
  return retail ? money(retail) : ''
})
/** What else the price needs said: "ex GST" for a business buyer shown prices without it, and "Packs of 12" where a price list does not sell it one by one. */
const packs = computed(() => { const { terms }: TradePriced = props.product; return [storefront.trade.exTax.value, terms ? soldIn(terms) : ''].filter(Boolean).join(' · ') })
const image = computed(() => props.product.imageUrls?.[0])
const secondImage = computed(() => props.product.imageUrls?.[1])
const subtitle = computed(() => props.product.detail?.subtitle.trim())
const badges = computed(() => cardClaimBadges(storefront.chrome.value.claimBadges, props.product.detail?.claimBadges))
/** A kit's parts in one line, and what it saves against buying them one by one, at the usual price. */
const kitLine = computed(() => kitContentsLine(props.product.components ?? []))
const kitSave = computed(() => {
  const currency = storefront.currency.value
  const kitPrice = parseDecimal(retailPriceFor(props.product, lowestPrice(props.product)) ?? lowestPrice(props.product), currency)
  const saving = kitPrice ? kitSaving(props.product.components ?? [], kitPrice) : null
  return saving ? storefront.formatMoney(saving) : ''
})
/** "Subscribe available" on the photo, when the store's theme asks for it and a plan is offered to this shopper. */
const subscribable = computed(() => !!purchaseOptionsSettings(storefront.theme.value)?.cardBadge
  && plansOfferedTo(storefront.channel.value.id, props.product.id).length > 0)
</script>

<template>
  <div class="sf-card-cell" :class="{ 'sf-card-cell--badges': badges.length }">
    <StorefrontAnchor :href="`/products/${productHandle(product)}`" class="sf-card">
      <span class="sf-card__media" aria-hidden="true">
        <img v-if="image" :src="image" alt="" class="sf-card__image" loading="lazy">
        <img v-if="image && secondImage" :src="secondImage" alt="" class="sf-card__image sf-card__image--second" loading="lazy">
        <v-icon v-else size="44">{{ CATEGORY_ICONS[product.category] ?? 'package' }}</v-icon>
        <span v-if="!inStock(product)" class="sf-card__tag">Sold out</span>
        <span v-else-if="subscribable" class="sf-card__tag sf-card__tag--subscribe">Subscribe available</span>
      </span>
      <span v-if="subtitle" class="sf-card__subtitle">{{ subtitle }}</span>
      <span class="sf-card__name">{{ product.name }}</span>
      <span v-if="kitLine" class="sf-card__kit">{{ kitLine }}</span>
      <StorefrontRating v-if="product.rating" :average="product.rating.average" :count="product.rating.count" size="sm" />
      <template v-if="pricesShown">
        <span v-if="usual" class="sf-card__price">
          <span class="sf-card__trade">{{ priceNameOf(product) }}</span>
          {{ priceRange ? 'from ' : '' }}{{ price }}
          <s class="sf-card__was"><span class="sf-card__sr">Usual price </span>{{ usual }}</s>
          <span v-if="packs" class="sf-card__trade">{{ packs }}</span>
        </span>
        <span v-else class="sf-card__price"><template v-if="priceRange">From </template>{{ price }}<span v-if="packs" class="sf-card__trade">{{ packs }}</span></span>
        <span v-if="kitSave" class="sf-card__kit-save">Save {{ kitSave }} as a kit</span>
      </template>
    </StorefrontAnchor>
    <StorefrontClaimBadges :badges="badges" :label="`${product.name} badges`" />
  </div>
</template>

<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. */
.sf-card-cell {
  display: contents;
}

/* A card with badges: the card, then its badges, as one item of the grid. */
.sf-card-cell--badges {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.sf-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.sf-card:hover {
  text-decoration: none !important;
}

.sf-card:hover .sf-card__name {
  text-decoration: underline;
}

/* Stands in for the product photograph. */
.sf-card__media {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 1;
  margin-bottom: 6px;
  border-radius: 8px;
  background: linear-gradient(160deg, #f4f4f2 0%, #e6e5e1 100%);
  color: #8a8780;
}

.sf-card__tag {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--sf-badge-sold-out, #121011);
  color: var(--sf-on-badge-sold-out, #ffffff);
  font-size: 12px;
  font-weight: 600;
}

/* The merchant's own badge colours, as for "New" or "Bestseller". */
.sf-card__tag--subscribe {
  z-index: 1;
  background: var(--sf-badge-custom, #f0f0f0);
  color: var(--sf-on-badge-custom, #121011);
}

.sf-card__image {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  object-fit: cover;
}

.sf-card__image--second {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.25s ease;
}

.sf-card:hover .sf-card__image--second,
.sf-card:focus-visible .sf-card__image--second {
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .sf-card__image--second {
    transition: none;
  }
}

.sf-card__subtitle {
  color: var(--sf-muted, #5f5f5f);
  font-size: 13px;
  line-height: 18px;
}

.sf-card__name {
  font-size: 15px;
  line-height: 20px;
}

.sf-card__price {
  font-size: 15px;
  font-weight: 600;
}

/* A kit: what it includes, quiet like the subtitle, and its saving under the price. */
.sf-card__kit {
  color: var(--sf-muted, #5f5f5f);
  font-size: 13px;
  line-height: 18px;
}

.sf-card__kit-save {
  font-size: 13px;
  font-weight: 600;
  line-height: 18px;
}

/* A trade buyer's card: "Trade price" over the price, the usual price struck through beside it. */
.sf-card__trade {
  display: block;
  color: var(--sf-muted, #5f5f5f);
  font-size: 12px;
  font-weight: 600;
  line-height: 16px;
}

.sf-card__was {
  margin-left: 6px;
  color: var(--sf-muted, #5f5f5f);
  font-size: 13px;
  font-weight: 400;
}

.sf-card__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
