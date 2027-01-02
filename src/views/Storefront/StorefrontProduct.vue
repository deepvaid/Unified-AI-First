<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { priceNameOf } from '@/b2b/pricing'
import { useCommerceStore } from '@/stores/useCommerce'
import { toHandle } from '@/stores/useProductExtras'
import { useStorefrontCartStore } from '@/stores/useStorefrontCart'
import type { CartChoice } from '@/stores/useStorefrontCart'
import { parseDecimal, toDecimal } from '@/maropay/money'
import { priceForQty } from '@/storefront/cart'
import { claimBadgesFor, kitPartLabel, kitSaving, reviewDateLabel } from '@/storefront/productContent'
import { cheapestSelection, pagePrice, priceFor, productRows } from '@/storefront/productPage'
import { purchaseOptionsSettings } from '@/storefront/themeSections'
import { variantAvailable, variantFor } from '@/storefront/variants'
import { ONE_TIME, defaultOptionId, linePlan, purchaseOptions, renewalStep } from '@/subscriptions/plans'
import type { RenewalStep } from '@/subscriptions/plans'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontClaimBadges from './StorefrontClaimBadges.vue'
import StorefrontExpressButtons from './StorefrontExpressButtons.vue'
import StorefrontNotFound from './StorefrontNotFound.vue'
import StorefrontPayMark from './StorefrontPayMark.vue'
import StorefrontPricesHidden from './StorefrontPricesHidden.vue'
import StorefrontProductCard from './StorefrontProductCard.vue'
import StorefrontPurchaseOptions from './StorefrontPurchaseOptions.vue'
import StorefrontRating from './StorefrontRating.vue'
import StorefrontVariantPicker from './StorefrontVariantPicker.vue'
import { STOREFRONT } from './storefrontContext'
import { CATEGORY_ICONS, inStock, priceOf, productFromHandle, relatedProducts, storefrontProducts } from './storefrontCatalog'
import { useQuantityBox } from './storefrontQuantity'
import { plansOfferedTo, rowsAsOffered } from './storefrontTrade'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import { recommendFor, recommendationHeading } from '@/storefront/search'
import StorefrontProductPage from './product/StorefrontProductPage.vue'
import StorefrontQuantityPrices from './product/StorefrontQuantityPrices.vue'
import StorefrontProductRows from './product/StorefrontProductRows.vue'

// A product page (/products/:handle). Everything below the price follows the
// store's payment setup in Store › Payments: instalment lines for approved buy
// now, pay later methods, express buttons, and the methods the store accepts.
// An approved trade buyer sees their trade price, labelled, with the usual price
// struck through, and buys once: no subscription plans (plansOfferedTo). So a
// product sold only on a plan (Product.purchaseOption, a starter kit) says it
// can't be bought with a business account; for everyone else it offers its plans
// and no one-time purchase, the preselected plan (else the first) chosen, and
// with no active plan to offer it says it can't be bought now. A plan
// that renews the product as another (the kit, then refills) says what later
// deliveries send and cost, and the cart line keeps that step (linePlan).
// A theme with the sections drawing (Northfold, Torqline) draws its product
// template instead (./product/StorefrontProductPage.vue); this page's own drawing
// below is the classic one every other theme keeps.
//
// A product with options gets the variant picker (StorefrontVariantPicker). The page
// opens on its lowest-priced variant that can be bought, so its price reads as it
// always did; the price, the stock line and every purchase option follow the choice,
// and a variant on sale shows its usual price struck through (an approved trade
// buyer's trade price wins over that). While a plan tied to one variant is chosen the
// picker steps aside and the page sells that variant. Add to cart and express buy
// carry the variant, and a line on a plan carries it into the subscription.
//
// Health and supplements (data-led, so a product without the data looks as before):
// stars and claim badges under the title, the product template's rows (the
// description, then a supplement's facts, ingredients, directions, warnings and FAQ)
// with the store's disclaimer under them, and its reviews below. Stars and reviews
// follow the template's "Show reviews" setting. A kit (a product with components)
// lists what is in it under the stock line, with what it saves against buying the
// parts one by one when their prices add up to more.
//
// On a store that shows prices to approved trade buyers only, everyone else sees the
// pictures, the description, the rows and the reviews, but no price, plan, Add to cart,
// express button or payment mark: StorefrontPricesHidden asks them to sign in or apply.

const route = useRoute()
const router = useRouter()
const storefront = inject(STOREFRONT)!
const { sectionsDrawing } = storefront
const commerce = useCommerceStore()
const subscriptions = useSubscriptionsStore()
const cart = useStorefrontCartStore()

const channelId = computed(() => storefront.channel.value.id)
/** False on a store that shows prices to approved trade buyers only, for everyone else. */
const pricesShown = computed(() => storefront.trade.pricesShown.value)
const product = computed(() => productFromHandle(commerce.products, channelId.value, String(route.params.handle ?? '')))
const currency = computed(() => storefront.currency.value)
const asMoney = (decimal: string) => parseDecimal(decimal, currency.value)

// ── The choice ───────────────────────────────────────────────────────────────
const choices = computed(() => product.value?.detail?.options ?? [])
const hasChoice = computed(() => choices.value.length > 0)
const selection = ref<Record<string, string>>({})
const picker = ref<{ validate: () => boolean } | null>(null)
/** The variant the shopper's selection names; undefined for a product without options. */
const chosen = computed(() => (product.value && hasChoice.value ? variantFor(product.value, selection.value) : undefined))
const variantById = (id: number) => product.value?.detail?.variantsList.find((v) => v.id === id)

// How to buy it: on one of its subscription plans, or once. A product on no plan
// has only "once", and then the page shows no options at all; a product sold only
// on a plan (a starter kit) has no "once". Each is priced from the chosen variant;
// a plan tied to one variant from that variant.
const chosenUnit = computed(() => (product.value ? asMoney(priceFor(product.value, chosen.value).price) ?? priceOf(product.value, currency.value) : null))
const options = computed(() => (product.value && chosenUnit.value
  ? purchaseOptions(chosenUnit.value, plansOfferedTo(channelId.value, product.value.id), (id) => {
    const variant = variantById(id)
    return variant ? asMoney(variant.price) : null
  }, product.value.purchaseOption)
  : []))
/**
 * Sold only on a plan, with no plan to offer: to an approved trade buyer, who buys
 * once (plansOfferedTo), or while no active plan sells it. It cannot be bought, and
 * the page says why in place of the buy button (planOnlyText).
 */
const planOnly = computed(() => product.value?.purchaseOption === 'subscription' && !options.value.some((o) => o.plan))
const planOnlyText = computed(() => (storefront.trade.buyer.value
  ? 'is sold on a subscription only, so it can’t be bought with a business account.'
  : 'is sold on a subscription only, and no subscription is available for it right now.'))
/** The store's products, hidden ones included: what a plan's renewal rule can send. */
const storeProducts = computed(() => commerce.products.filter((p) => p.channelIds?.includes(channelId.value)))
/** What each later delivery sends, by option, for a plan that renews this product as another (the kit, then refills). */
const renewals = computed(() => {
  const found: Record<string, RenewalStep> = {}
  for (const o of options.value) {
    const step = o.plan && product.value ? renewalStep(o.plan, product.value.id, storeProducts.value, currency.value) : undefined
    if (step) found[o.id] = step
  }
  return found
})
const optionId = ref(ONE_TIME)
const option = computed(() => options.value.find((o) => o.id === optionId.value) ?? null)
// The chosen plan can go while the page is open (the merchant pauses it): fall back to the default.
watch(() => options.value.map((o) => o.id).join(), () => {
  if (!option.value) optionId.value = firstOptionId()
})

/** The variant the chosen plan is tied to, while one is: the picker steps aside for it. */
const tied = computed(() => {
  const id = option.value?.plan?.variantId
  return hasChoice.value && id !== undefined ? variantById(id) : undefined
})
/** What the page sells now: the tied plan's variant, else the shopper's choice. */
const variant = computed(() => tied.value ?? chosen.value)

// ── What it costs ────────────────────────────────────────────────────────────
const shownPrice = computed(() => (product.value ? pagePrice(product.value, variant.value, { hasOptions: hasChoice.value }) : null))
const unit = computed(() => (product.value && shownPrice.value ? asMoney(shownPrice.value.price) ?? priceOf(product.value, currency.value) : null))
/** The usual price, when the page shows an approved trade buyer their trade price. */
const usual = computed(() => (shownPrice.value?.kind === 'trade' ? asMoney(shownPrice.value.usual) : null))
/** The chosen variant's usual price while it is on sale; only a product with options shows one. */
const was = computed(() => (shownPrice.value?.kind === 'sale' ? asMoney(shownPrice.value.was) : null))
// Instalments are quoted on one item, as stores do.
const offer = computed(() => (unit.value ? storefront.offerFor(unit.value) : null))
const formatMoney = storefront.formatMoney
const subtitle = computed(() => product.value?.detail?.subtitle.trim())
const collection = computed(() => product.value?.collections[0] ?? null)
// The row under the product. Once the store is connected to Merchandise Cloud, its
// product-page recommendation engine chooses and names it; otherwise it is the first
// products of the same category, as before.
const engine = computed(() => (storefront.searchable.value ? useMerchandisingStore().productEngineFor(channelId.value) : undefined))
const related = computed(() => {
  if (!product.value) return []
  return engine.value
    ? recommendFor(product.value, storefrontProducts(commerce.products, channelId.value), engine.value, useMerchandisingStore().engineAllows(channelId.value, engine.value))
    : relatedProducts(commerce.products, channelId.value, product.value)
})
const relatedHeading = computed(() => (engine.value && product.value ? recommendationHeading(engine.value.type, product.value.name) : 'You may also like'))
/** A product with options is sold out when the variant it sells is; one without, when the product is. */
const available = computed(() => {
  if (!product.value) return false
  if (!hasChoice.value) return inStock(product.value)
  return !variant.value || variantAvailable(variant.value)
})
/** A product saved without a brand has "—" for one in the admin; shoppers see no brand line. */
const vendor = computed(() => {
  const name = product.value?.vendor.trim()
  return name && name !== '—' ? name : ''
})
const description = computed(() => {
  const p = product.value
  if (!p) return ''
  const written = p.detail?.description?.trim()
  if (written) return written
  // The stand-in line needs a brand to read as a sentence; without one the section is left out.
  return vendor.value ? `${p.name} from ${vendor.value}, part of our ${p.category} range. Free shipping on every order.` : ''
})

// ── What the page tells beyond the price ─────────────────────────────────────
// The rows that open and close: the product template's collapsible rows (a table of a
// product's facts, what the theme says about delivery), else the description and a
// supplement's facts, ingredients, directions, warnings and FAQ, each only when the product
// has it. A row set to show only on products sold on a plan is left off one no plan offers.
/** The theme's product-detail section: its rows and its "Show reviews" setting. */
const detailSection = computed(() => (storefront.theme.value?.templates.product ?? []).find((s) => s.kind === 'product-detail' && !s.hidden))
const rows = computed(() => (product.value
  ? rowsAsOffered(channelId.value, product.value.id, productRows(detailSection.value?.blocks, product.value, { sizeGuide: false, hasPlans: plansOfferedTo(channelId.value, product.value.id).length > 0 }))
  : []))
/** A product with more to say than its description gets the rows; any other keeps its Description as before. */
const showsRows = computed(() => rows.value.some((row) => row.source !== 'description'))
/** A description the rows show is not shown again above them. */
const descriptionInRows = computed(() => showsRows.value && rows.value.some((row) => row.source === 'description'))
const disclaimer = computed(() => storefront.chrome.value.disclaimer?.trim() ?? '')
const badges = computed(() => claimBadgesFor(storefront.chrome.value.claimBadges, product.value?.detail?.claimBadges))
const showReviews = computed(() => detailSection.value?.settings.showReviews !== false)
const rating = computed(() => (showReviews.value ? product.value?.rating : undefined))
/** One row of reviews, newest first as seeded. */
const reviews = computed(() => (showReviews.value ? (product.value?.reviews ?? []).slice(0, 3) : []))
/** A kit's parts (Product.components), and what it saves against buying them one by one, at the usual price. */
const kitParts = computed(() => product.value?.components ?? [])
const kitSave = computed(() => {
  const price = usual.value ?? unit.value
  return price ? kitSaving(kitParts.value, price) : null
})

// How the theme's product template wants the purchase options shown (its purchase options
// block): boxed cards, radio rows or a dropdown, which one is chosen first, and a line under
// them. A theme without the block shows cards, as every store did.
const buyBox = computed(() => purchaseOptionsSettings(storefront.theme.value))
const optionsVariant = computed(() => (({ 'Radio buttons': 'radios', Dropdown: 'dropdown' } as const)[buyBox.value?.style as 'Radio buttons' | 'Dropdown'] ?? 'cards'))
const firstOptionId = () => defaultOptionId(options.value, buyBox.value?.subscriptionFirst)

const { qty, limit, terms, start, problem, up, down } = useQuantityBox(() => ({ product: product.value, variant: hasChoice.value ? variant.value : undefined, plan: option.value?.plan }))
/** What one costs at the quantity chosen, where a price list has prices by quantity. */
const byQuantity = computed(() => {
  if (!terms.value) return null
  const price = priceForQty({ price: terms.value.usual, terms: terms.value }, problem.value ? start.value : qty.value)
  return { price: asMoney(price), usual: Number(price) < Number(terms.value.usual) ? asMoney(terms.value.usual) : null }
})
const why = computed(() => problem.value || limit.value)
const quantityField = ref<HTMLInputElement>()
/** A quantity the price list does not sell says what it does sell, and the field takes the focus. */
function countable(): boolean {
  if (!problem.value) return true
  storefront.announce(problem.value)
  quantityField.value?.focus()
  return false
}
const added = ref(false)
/** Which of the product's pictures the gallery shows large. */
const shown = ref(0)
// A product page opens on its lowest-priced variant and its preselected plan, with one item and its first picture.
watch(() => product.value?.id, () => {
  qty.value = start.value
  added.value = false
  shown.value = 0
  selection.value = product.value ? cheapestSelection(product.value) : {}
  optionId.value = firstOptionId()
}, { immediate: true })
watch([optionId, selection], () => {
  added.value = false
})

/** Whether the choice can be bought; an option left unchosen says "Select a …" under it and takes focus. */
function ready(): boolean {
  if (hasChoice.value && !variant.value) {
    picker.value?.validate()
    return false
  }
  return available.value
}

function addToCart(): void {
  if (!product.value || planOnly.value || !ready() || !countable()) return
  const bought = option.value
  // A line on a plan keeps what later deliveries send and cost, worked out now.
  const choice: CartChoice = {
    ...(hasChoice.value && variant.value ? { variant: variant.value } : {}),
    ...(bought?.plan ? { plan: linePlan(bought.plan, renewals.value[bought.id]), price: toDecimal(bought.price) } : {}),
  }
  const put = cart.add(channelId.value, product.value, qty.value, choice)
  limit.value = put.why
  if (put.why) storefront.announce(put.why)
  added.value = put.qty > 0
}

/** Express buys just this item, in the variant chosen, without touching the cart. */
function buyNow(methodId: string): void {
  if (!product.value || planOnly.value || !ready() || !countable()) return
  const sold = hasChoice.value ? variant.value : undefined
  void router.push({
    path: storefront.link('/checkout'),
    query: { buy: String(product.value.id), qty: String(qty.value), express: methodId, ...(sold ? { variant: String(sold.id) } : {}) },
  })
}
</script>

<template>
  <StorefrontProductPage v-if="product && sectionsDrawing" :key="product.id" :product="product" />
  <div v-else-if="product && unit && offer" class="sf-pdp">
    <nav class="sf-crumbs" aria-label="Breadcrumb">
      <StorefrontAnchor href="/">Home</StorefrontAnchor>
      <span aria-hidden="true">›</span>
      <template v-if="collection">
        <StorefrontAnchor :href="`/collections/${toHandle(collection)}`">{{ collection }}</StorefrontAnchor>
        <span aria-hidden="true">›</span>
      </template>
      <span aria-current="page">{{ product.name }}</span>
    </nav>

    <div class="sf-pdp__main">
      <div v-if="product.imageUrls?.length" class="sf-pdp__gallery">
        <div class="sf-pdp__media">
          <img :src="product.imageUrls[shown] ?? product.imageUrls[0]" :alt="product.name" class="sf-pdp__image">
        </div>
        <ul v-if="product.imageUrls.length > 1" class="sf-pdp__thumbs" :aria-label="`Pictures of ${product.name}`">
          <li v-for="(url, index) in product.imageUrls" :key="url">
            <button
              type="button"
              class="sf-pdp__thumb"
              :class="{ 'sf-pdp__thumb--on': shown === index }"
              :aria-label="`Show picture ${index + 1} of ${product.imageUrls.length}`"
              :aria-current="shown === index ? 'true' : undefined"
              @click="shown = index"
            >
              <img :src="url" alt="">
            </button>
          </li>
        </ul>
      </div>
      <!-- Stands in for the product photographs. -->
      <div v-else class="sf-pdp__media" aria-hidden="true">
        <v-icon size="112">{{ CATEGORY_ICONS[product.category] ?? 'package' }}</v-icon>
      </div>

      <div class="sf-pdp__info">
        <p v-if="vendor" class="sf-pdp__vendor">{{ vendor }}</p>
        <h1 class="sf-pdp__title sf-heading-font">{{ product.name }}</h1>
        <p v-if="subtitle" class="sf-pdp__subtitle">{{ subtitle }}</p>
        <StorefrontRating v-if="rating" class="sf-pdp__rating" :average="rating.average" :count="rating.count" />
        <StorefrontClaimBadges v-if="badges.length" :badges="badges" :label="`${product.name} badges`" />
        <template v-if="pricesShown">
          <p v-if="byQuantity ? byQuantity.usual : usual" class="sf-pdp__price">
            <span class="sf-pdp__trade">{{ priceNameOf(product) }}</span>
            {{ shownPrice?.from && !byQuantity ? 'from ' : '' }}{{ formatMoney(byQuantity?.price ?? unit) }}
            <s class="sf-pdp__was"><span class="sf-pdp__sr">Usual price </span>{{ formatMoney((byQuantity ? byQuantity.usual : usual) ?? unit) }}</s>
          </p>
          <p v-else-if="was" class="sf-pdp__price">
            <span class="sf-pdp__sr">Sale price </span>{{ formatMoney(unit) }}
            <s class="sf-pdp__was"><span class="sf-pdp__sr">Usual price </span>{{ formatMoney(was) }}</s>
          </p>
          <p v-else class="sf-pdp__price"><template v-if="shownPrice?.from">From </template>{{ formatMoney(unit) }}</p>

          <p v-if="storefront.trade.exTax.value" class="sf-pdp__trade">{{ storefront.trade.exTaxNote(byQuantity?.price ?? unit, formatMoney) }}</p>

          <p v-if="offer.payIn4.labels.length" class="sf-pdp__instalments">
            <span>or 4 interest-free payments of <strong>{{ formatMoney(offer.payIn4.amount) }}</strong> with</span>
            <template v-for="(label, index) in offer.payIn4.labels" :key="label">
              <span v-if="index" class="sf-muted">or</span>
              <StorefrontPayMark :mark="label" />
            </template>
          </p>
          <p v-if="offer.monthly.labels.length" class="sf-pdp__instalments">
            <span>or from <strong>{{ formatMoney(offer.monthly.amount) }}/mo</strong> with</span>
            <StorefrontPayMark v-for="label in offer.monthly.labels" :key="label" :mark="label" />
          </p>
        </template>

        <p class="sf-pdp__stock" :class="{ 'sf-pdp__stock--out': !available }">
          <span class="sf-pdp__dot" aria-hidden="true" />
          {{ available ? 'In stock, ready to ship' : 'Sold out' }}
        </p>

        <section v-if="kitParts.length" class="sf-pdp__kit" aria-labelledby="sf-pdp-kit">
          <h2 id="sf-pdp-kit" class="sf-pdp__kit-title">In this kit</h2>
          <ul class="sf-pdp__kit-list">
            <li v-for="part in kitParts" :key="part.productId">{{ kitPartLabel(part) }}</li>
          </ul>
          <p v-if="kitSave && pricesShown" class="sf-pdp__kit-save">You save {{ formatMoney(kitSave) }} compared with buying each one on its own.</p>
        </section>

        <StorefrontVariantPicker v-if="hasChoice && !tied" :key="product.id" ref="picker" v-model="selection" :product="product" />
        <p v-else-if="tied" class="sf-pdp__tied">On this plan: {{ tied.title }}</p>

        <StorefrontPricesHidden v-if="!pricesShown" />
        <template v-else>
          <StorefrontPurchaseOptions
            v-if="options.some((o) => o.plan)"
            v-model="optionId"
            :options="options"
            :format-money="formatMoney"
            :renewals="renewals"
            :variant="optionsVariant"
            :policy-text="subscriptions.promiseOn(channelId, buyBox?.policyText ?? '')"
            :terms-href="buyBox?.termsLink"
            :account-href="buyBox ? '/account' : ''"
          />

          <p v-if="planOnly" class="sf-pdp__plan-only">
            <v-icon size="18" aria-hidden="true">info</v-icon>
            <span>{{ product.name }} {{ planOnlyText }}</span>
          </p>
          <StorefrontQuantityPrices v-if="terms && available && !planOnly" :terms="terms" :qty="qty" :format-money="formatMoney" @pick="(from) => { qty = from }" />
          <div v-if="!planOnly" class="sf-pdp__buy">
            <div class="sf-qty" role="group" :aria-label="`Quantity of ${product.name}`">
              <button type="button" aria-label="Decrease quantity" :disabled="down === null || !available" @click="qty = down ?? qty">
                <v-icon size="16">minus</v-icon>
              </button>
              <input ref="quantityField" v-model.number="qty" type="number" inputmode="numeric" min="1" aria-label="Quantity" :aria-invalid="!!problem" :aria-describedby="why ? 'sf-pdp-limit' : undefined" :disabled="!available">
              <button type="button" aria-label="Increase quantity" :disabled="up === null || !available" @click="qty = up ?? qty">
                <v-icon size="16">plus</v-icon>
              </button>
            </div>
            <button type="button" class="sf-button sf-pdp__add" :disabled="!available" @click="addToCart">
              {{ !available ? 'Sold out' : option?.plan ? 'Add subscription to cart' : 'Add to cart' }}
            </button>
          </div>
          <p v-if="why" id="sf-pdp-limit" class="sf-field__error">{{ why }}</p>
          <p v-if="added" class="sf-pdp__added" role="status">
            <v-icon size="18">circle-check</v-icon>
            <span>Added to your cart.</span>
            <StorefrontAnchor href="/cart-page">View cart ({{ cart.count(channelId) }})</StorefrontAnchor>
          </p>

          <!-- Express buttons skip the checkout form, and with it the consent a subscription needs. -->
          <div v-if="offer.express.length && available && !option?.plan && !planOnly" class="sf-pdp__express">
            <p class="sf-or">or buy now with</p>
            <StorefrontExpressButtons :methods="offer.express" @pick="buyNow" />
          </div>

          <div v-if="offer.methods.length" class="sf-pdp__trust">
            <p class="sf-pdp__secure"><v-icon size="16">lock</v-icon> {{ offer.cardsVia === 'maropay' ? 'Secure checkout with Maropay' : 'Secure checkout' }}</p>
            <ul class="sf-marks" aria-label="Ways to pay">
              <li v-for="mark in offer.acceptedMarks" :key="mark"><StorefrontPayMark :mark="mark" /></li>
            </ul>
          </div>
        </template>

        <section v-if="description && !descriptionInRows" class="sf-pdp__desc" aria-labelledby="sf-pdp-desc">
          <h2 id="sf-pdp-desc" class="sf-pdp__desc-title">Description</h2>
          <p v-for="(paragraph, index) in description.split(/\n\s*\n/)" :key="index">{{ paragraph }}</p>
        </section>

        <template v-if="showsRows">
          <StorefrontProductRows :rows="rows" class="sf-pdp__rows" />
          <p v-if="disclaimer" class="sf-pdp__disclaimer">{{ disclaimer }}</p>
        </template>
      </div>
    </div>

    <section v-if="reviews.length" class="sf-pdp__reviews" aria-labelledby="sf-pdp-reviews">
      <div class="sf-pdp__reviews-head">
        <h2 id="sf-pdp-reviews" class="sf-section-title">Reviews</h2>
        <StorefrontRating v-if="rating" :average="rating.average" :count="rating.count" />
      </div>
      <ul class="sf-pdp__review-list">
        <li v-for="review in reviews" :key="`${review.author} ${review.date}`" class="sf-review">
          <StorefrontRating :average="review.rating" size="sm" />
          <h3 class="sf-review__title">{{ review.title }}</h3>
          <p class="sf-review__text">{{ review.text }}</p>
          <p class="sf-review__by">{{ review.author }} · <time :datetime="review.date">{{ reviewDateLabel(review.date) }}</time></p>
        </li>
      </ul>
    </section>

    <section v-if="related.length" class="sf-pdp__related" aria-labelledby="sf-pdp-related">
      <h2 id="sf-pdp-related" class="sf-section-title">{{ relatedHeading }}</h2>
      <div class="sf-grid">
        <StorefrontProductCard v-for="item in related" :key="item.id" :product="item" />
      </div>
    </section>
  </div>
  <StorefrontNotFound v-else />
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. */
.sf-pdp {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px 24px 0;
}

.sf-pdp__main {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: 48px;
  margin-top: 24px;
}

.sf-pdp__media {
  position: sticky;
  top: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 1;
  border-radius: 8px;
  background: linear-gradient(160deg, #f4f4f2 0%, #e6e5e1 100%);
  color: #8a8780;
}

/* A product with pictures: the large one, then a thumbnail for each. The pair stays in view together. */
.sf-pdp__gallery {
  position: sticky;
  top: 24px;
  align-self: start;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.sf-pdp__gallery .sf-pdp__media {
  position: static;
}

.sf-pdp__thumbs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sf-pdp__thumb {
  display: block;
  width: 72px;
  aspect-ratio: 1;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 8px;
  background: none;
  overflow: hidden;
  cursor: pointer;
}

.sf-pdp__thumb--on {
  border-color: var(--sf-text, #121011);
}

.sf-pdp__thumb:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-pdp__thumb img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.sf-pdp__info {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.sf-pdp__info > p {
  margin: 0;
}

.sf-pdp__vendor {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: var(--sf-muted, #5f5f5f);
}

.sf-pdp__title {
  margin: -8px 0 0;
  font-size: 34px;
  line-height: 1.2;
  font-weight: 700;
}

.sf-pdp__image {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  object-fit: cover;
}

.sf-pdp__subtitle {
  margin: -8px 0 0;
  color: var(--sf-muted, #5f5f5f);
  font-size: 16px;
}

.sf-pdp__rating {
  margin-top: -8px;
}

.sf-pdp__price {
  font-size: 24px;
  font-weight: 600;
}

/* A trade buyer's price: "Trade price" over it, the usual price struck through beside it. */
.sf-pdp__trade {
  display: block;
  color: var(--sf-muted, #5f5f5f);
  font-size: 13px;
  font-weight: 600;
  line-height: 18px;
}

.sf-pdp__was {
  margin-left: 8px;
  color: var(--sf-muted, #5f5f5f);
  font-size: 16px;
  font-weight: 400;
}

.sf-pdp__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.sf-pdp__instalments {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: -8px !important;
  font-size: 14px;
}

.sf-pdp__stock {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.sf-pdp__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #2e7d32;
}

.sf-pdp__stock--out .sf-pdp__dot {
  background: #9e9e9e;
}

.sf-pdp__buy {
  display: flex;
  gap: 12px;
}

.sf-pdp__add {
  flex: 1;
}

.sf-pdp__added {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #2e7d32;
}

.sf-pdp__added a {
  color: var(--sf-text, #121011);
  text-decoration: underline;
}

.sf-pdp__express {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sf-pdp__trust {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  border-radius: 8px;
  background: #f7f7f5;
}

.sf-pdp__secure {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.sf-pdp__desc {
  padding-top: 16px;
  border-top: 1px solid var(--sf-divider, #f0f0f0);
}

.sf-pdp__desc-title {
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 700;
}

.sf-pdp__desc p {
  margin: 0;
}

/* A kit's parts: a quiet box, as the trust block under the buy button. */
.sf-pdp__kit {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  border-radius: 8px;
  /* The classic drawing sets no surface: mix one from the theme's own text and background, as the sections drawing does. */
  background: var(--sf-surface, color-mix(in srgb, var(--sf-text, #121011) 4%, var(--sf-bg, #ffffff)));
  color: var(--sf-text, #121011);
  font-size: 14px;
}

.sf-pdp__kit-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
}

.sf-pdp__kit-list {
  margin: 0;
  padding-left: 20px;
}

.sf-pdp__kit-save {
  margin: 0;
  font-weight: 600;
}

/* A product sold only on a plan, with no plan to offer (a trade buyer, or none active): in place of the buy button. */
.sf-pdp__plan-only {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 14px;
}

/* While a plan tied to one variant is chosen, in place of the picker. */
.sf-pdp__tied {
  font-size: 14px;
  font-weight: 600;
}

/* The store's disclaimer under the rows: small and quiet. */
.sf-pdp__disclaimer {
  color: var(--sf-muted, #5f5f5f);
  font-size: 12px;
  line-height: 18px;
}

/* Three reviews in a row, under the product. */
.sf-pdp__reviews {
  margin-top: 64px;
}

.sf-pdp__reviews-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 16px;
  margin-bottom: 24px;
}

.sf-pdp__reviews-head .sf-section-title {
  margin: 0;
}

.sf-pdp__review-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sf-review {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 20px;
  border: 1px solid color-mix(in srgb, var(--sf-text, #121011) 12%, transparent);
  border-radius: var(--sf-radius, 8px);
}

.sf-review__title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  line-height: 22px;
}

.sf-review__text {
  margin: 0;
  font-size: 15px;
  line-height: 24px;
}

.sf-review__by {
  margin: auto 0 0;
  color: var(--sf-muted, #5f5f5f);
  font-size: 13px;
  line-height: 18px;
}

.sf-pdp__desc p + p {
  margin-top: 12px;
}

/* The rows that open and close, under the description. */
.sf-pdp__rows {
  margin-top: 24px;
}

.sf-pdp__related {
  margin-top: 64px;
}

@media (max-width: 900px) {
  .sf-pdp__main {
    grid-template-columns: 1fr;
    gap: 24px;
  }

  .sf-pdp__review-list {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .sf-pdp__media,
  .sf-pdp__gallery {
    position: static;
  }

  .sf-pdp__title {
    font-size: 28px;
  }
}
</style>
