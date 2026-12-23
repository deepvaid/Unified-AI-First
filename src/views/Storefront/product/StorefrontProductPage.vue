<script setup lang="ts">
import { computed, inject, provide } from 'vue'
import type { Product } from '@/stores/useCommerce'
import { useCommerceStore } from '@/stores/useCommerce'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { toHandle } from '@/storefront/handles'
import { forSameAudience, forSameVehicles, relatedByCollection } from '@/storefront/productPage'
import { reviewsInSections } from '@/storefront/productSections'
import { RECOMMENDATION_ROW, recommendFor, recommendationHeading } from '@/storefront/search'
import type { ThemeSection } from '@/storefront/themeSections'
import StorefrontAnchor from '../StorefrontAnchor.vue'
import { sectionComponent } from '../sections'
import { STOREFRONT, STOREFRONT_PRODUCT } from '../storefrontContext'
import { storefrontProducts } from '../storefrontCatalog'
import StorefrontProductMain from './StorefrontProductMain.vue'
import StorefrontProductRecommendations from './StorefrontProductRecommendations.vue'

// A product page drawn by the sections drawing (a theme with `drawing: 'sections'`:
// Northfold, Torqline, Vitaheal…). It draws the theme's product template in order: the
// `product-detail` section (gallery and buy box, StorefrontProductMain), a
// `featured-products` section (the row of other products), and any other section the
// template holds (a product story, benefit pillars, a comparison table, a FAQ…), each
// through its component in ../sections, which reads this product (STOREFRONT_PRODUCT).
// The header and footer sections are the layout's. A template without a product-detail
// section still gets one, because the page is the product; a hidden one is drawn all
// the same. The buy box and the row sit on the page's measure; the other sections set
// their own, so a tinted one can be a band the width of the window.

const props = defineProps<{ product: Product }>()
const storefront = inject(STOREFRONT)!
const commerce = useCommerceStore()
provide(STOREFRONT_PRODUCT, computed(() => props.product))

const channelId = computed(() => storefront.channel.value.id)
const collection = computed(() => props.product.collections[0] ?? null)

const DEFAULT_DETAIL: ThemeSection = { id: 'product-detail', kind: 'product-detail', label: 'Product information', settings: {} }
const OWN_KINDS = ['header', 'footer', 'announcement-bar']

const sections = computed<ThemeSection[]>(() => {
  const template = storefront.theme.value?.templates.product ?? []
  const drawn = template.filter((s) => s.kind === 'product-detail'
    || (!s.hidden && !OWN_KINDS.includes(s.kind) && (s.kind === 'featured-products' || !!sectionComponent(s.kind))))
  const detail = drawn.find((s) => s.kind === 'product-detail')
  return detail ? drawn.filter((s) => s.kind !== 'product-detail' || s === detail) : [DEFAULT_DETAIL, ...drawn]
})

/** The template shows the product's reviews in a section of their own, so the buy box leaves them out. */
const reviewsElsewhere = computed(() => reviewsInSections(storefront.theme.value?.templates.product))

// The row under the product. Once the store is connected to Merchandise Cloud its
// product-page engine chooses and names it ("Goes well with Linen Overshirt");
// otherwise it is the product's own collection, under the section's title. Either
// way it keeps to the piece's wearer: a men's piece is shown with men's pieces and
// those for everyone, never a women's one. On an auto-parts store it keeps to parts
// that fit: the shopper's vehicle once one is chosen, else a vehicle this part fits
// (universal parts always), so truck brake pads never lead to the car pads.
const engine = computed(() => (storefront.searchable.value ? useMerchandisingStore().productEngineFor(channelId.value) : undefined))
const listed = computed(() => {
  const sameAudience = forSameAudience(storefrontProducts(commerce.products, channelId.value), props.product)
  return storefront.sellsParts.value ? forSameVehicles(sameAudience, props.product, storefront.vehicle.value) : sameAudience
})

function rowFor(section: ThemeSection): { heading: string; products: Product[] } {
  const wanted = Number(section.settings.productCount)
  const count = Number.isFinite(wanted) && wanted > 0 ? Math.min(wanted, RECOMMENDATION_ROW) : RECOMMENDATION_ROW
  if (engine.value) {
    return {
      heading: recommendationHeading(engine.value.type, props.product.name),
      products: recommendFor(props.product, listed.value, engine.value, useMerchandisingStore().engineAllows(channelId.value, engine.value)).slice(0, count),
    }
  }
  const title = typeof section.settings.title === 'string' && section.settings.title.trim() ? section.settings.title.trim() : 'You may also like'
  return { heading: title, products: relatedByCollection(listed.value, props.product, count) }
}
</script>

<template>
  <div class="sf-pp">
    <nav class="sf-pp__measure sf-pp__crumbs" aria-label="Breadcrumb">
      <ol>
        <li><StorefrontAnchor href="/">Home</StorefrontAnchor></li>
        <li v-if="collection">
          <StorefrontAnchor :href="`/collections/${toHandle(collection)}`">{{ collection }}</StorefrontAnchor>
        </li>
        <li><span aria-current="page">{{ product.name }}</span></li>
      </ol>
    </nav>

    <template v-for="section in sections" :key="section.id">
      <div v-if="section.kind === 'product-detail'" class="sf-pp__measure">
        <StorefrontProductMain :product="product" :section="section" :reviews-elsewhere="reviewsElsewhere" />
      </div>
      <div v-else-if="section.kind === 'featured-products'" class="sf-pp__measure">
        <StorefrontProductRecommendations v-bind="rowFor(section)" />
      </div>
      <component :is="sectionComponent(section.kind)" v-else :section="section" />
    </template>
  </div>
</template>

<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. */
.sf-pp {
  width: 100%;
  padding-top: 20px;
}

/* The breadcrumb, the buy box and the row of other products, on the page's measure. */
.sf-pp__measure {
  box-sizing: border-box;
  width: 100%;
  max-width: var(--sf-measure, 1200px);
  margin: 0 auto;
  padding: 0 var(--sf-gutter, 24px);
}

.sf-pp__crumbs {
  margin-bottom: 20px;
  font-size: 13px;
  line-height: 20px;
}

.sf-pp__crumbs ol {
  display: flex;
  flex-wrap: wrap;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sf-pp__crumbs li {
  display: inline-flex;
  align-items: center;
  min-width: 0;
}

/* A separator the screen reader does not read out. */
.sf-pp__crumbs li + li::before {
  content: '/';
  content: '/' / '';
  margin: 0 10px;
  color: var(--sf-muted, #66625c);
}

.sf-pp__crumbs a {
  color: var(--sf-muted, #66625c) !important;
}

.sf-pp__crumbs a:hover {
  color: var(--sf-text, #121011) !important;
}

.sf-pp__crumbs a:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

@media (max-width: 900px) {
  .sf-pp {
    padding-top: 12px;
  }

  .sf-pp__crumbs {
    margin-bottom: 12px;
  }
}
</style>
