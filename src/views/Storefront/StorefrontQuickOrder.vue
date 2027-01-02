<script setup lang="ts">
import { computed, inject, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { findQuickOrderRows, minOrderAmount, minOrderShortfall, quickOrderRows } from '@/b2b/ordering'
import type { QuickOrderRow } from '@/b2b/ordering'
import { parseDecimal, sum, zero } from '@/maropay/money'
import type { Money } from '@/maropay/money'
import { breaksOf, qtyProblem, soldIn } from '@/b2b/quantity'
import { priceForQty, quantityProblem, roomFor, unitsToSell } from '@/storefront/cart'
import { describeVariant } from '@/storefront/variants'
import { useCommerceStore } from '@/stores/useCommerce'
import type { Product } from '@/stores/useCommerce'
import { MAX_QTY, useStorefrontCartStore } from '@/stores/useStorefrontCart'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontPasteList from './StorefrontPasteList.vue'
import StorefrontSaveList from './StorefrontSaveList.vue'
import { lineOfRow } from './buyerLines'
import { STOREFRONT } from './storefrontContext'
import { productHandle, storefrontProducts } from './storefrontCatalog'
import { useStorefrontDiscount } from './storefrontDiscount'

// Quick order (/quick-order): an approved trade buyer's whole order on one page.
// Every product the store sells, one row for each thing that can be ordered (a
// variant, or a product without a choice), at the buyer's trade price, with a
// quantity to type. "Add to cart" adds every row that has a quantity and goes to
// the cart. The rows are src/b2b/ordering.ts; the prices are the ones every other
// page shows this buyer (storefrontProducts). Anyone else is told what the page is
// for and where to apply or sign in. A field above the table narrows the rows to a
// SKU (a part number, on a parts store) or a name; a quantity typed on a row that is
// then hidden still counts.

const router = useRouter()
const storefront = inject(STOREFRONT)!
const commerce = useCommerceStore()
const cart = useStorefrontCartStore()
const shopper = useStorefrontShopperStore()

const channelId = computed(() => storefront.channel.value.id)
const currency = computed(() => storefront.currency.value)
const formatMoney = storefront.formatExact
/** "ex GST" while prices are shown without it. */
const exTax = computed(() => storefront.trade.exTax.value)
const buyer = computed(() => storefront.trade.buyer.value)
/** A price list gives the buyer a discount here today; with none (paused, or a theme without one applied) the page says plain prices. */
const tradePriced = computed(() => storefront.trade.discount.value > 0)
const signedIn = computed(() => shopper.emailFor(channelId.value))

const rows = computed<QuickOrderRow<Product>[]>(() => quickOrderRows(storefrontProducts(commerce.products, channelId.value)))
const asMoney = (decimal: string): Money => parseDecimal(decimal, currency.value) ?? zero(currency.value)

/** What the buyer typed to find a row; the table shows the rows it matches. */
const find = ref('')
const shown = computed(() => findQuickOrderRows(rows.value, find.value))
/** A parts store's SKUs are part numbers, and that is the word its buyers use. */
const codeName = computed(() => (rows.value.some((row) => row.product.detail?.fitment) ? 'part number' : 'SKU'))

/** The row's choice as a cart line says it ("Size M · Black", "Lemon & Ginger"); "" for a product without a choice. */
function optionOf(row: QuickOrderRow<Product>): string {
  const variant = row.variant && row.product.detail?.variantsList.find((v) => v.id === row.variant!.id)
  return variant ? describeVariant(variant, row.product.detail!.options) : ''
}

/** A row as its quantity field names it: two flavours of one product must not sound alike. */
function nameOf(row: QuickOrderRow<Product>): string {
  const option = optionOf(row)
  return option ? `${row.name}, ${option}` : row.name
}

// ── Quantities ───────────────────────────────────────────────────────
// By row key. A row left empty, or at 0, is not ordered. One that cannot be ordered as
// typed (more than is in stock or than the cart takes, or no whole number) says why,
// counts for nothing, and holds Add to cart until it is put right.

const quantities = ref<Record<string, number | ''>>({})
const problems = computed(() => Object.fromEntries(rows.value.filter((row) => row.inStock).map((row) => {
  const variantId = row.variant?.id
  const item = { productId: row.product.id, ...(variantId === undefined ? {} : { variantId }) }
  const typed = Number(quantities.value[row.key] ?? 0)
  const wrong = quantityProblem(quantities.value[row.key], roomFor(cart.linesFor(channelId.value), item, unitsToSell(row.product, variantId)))
  return [row.key, wrong || (typed && row.terms ? qtyProblem(row.terms, typed) : '')]
})))
function qtyOf(row: QuickOrderRow<Product>): number {
  return row.inStock && !problems.value[row.key] ? Number(quantities.value[row.key] ?? 0) : 0
}
/** What one costs in the quantity typed; before that, in the smallest order. */
const unitOf = (row: QuickOrderRow<Product>): string => priceForQty(row, qtyOf(row))
/** "12+ $6.20", and how it is sold: what a buyer needs to know before typing a number. */
function factsOf({ terms }: QuickOrderRow<Product>): string[] {
  if (!terms) return []
  const steps = breaksOf(terms)
  return [...(steps.length > 1 ? steps.slice(1).map(({ from, price }) => `${from}+ ${formatMoney(asMoney(price))}`) : []), soldIn(terms)].filter(Boolean)
}
const lineTotal = (row: QuickOrderRow<Product>): Money => {
  const unit = asMoney(unitOf(row))
  return { ...unit, amount: unit.amount * qtyOf(row) }
}
const ordered = computed(() => rows.value.filter((row) => qtyOf(row) > 0))
const total = computed(() => sum(ordered.value.map(lineTotal), currency.value))
const units = computed(() => ordered.value.reduce((n, row) => n + qtyOf(row), 0))

// ── The store's minimum order ────────────────────────────────────────
// Counted on the whole order: what is typed here and what the cart already holds,
// less the discount code applied in the cart, as the cart and checkout count it.

const orderBar = ref<HTMLElement>()
watch(orderBar, (bar, _, cleanup) => {
  if (!bar) return
  const root = document.documentElement.style
  const observer = new ResizeObserver(() => root.setProperty('--sf-bottom-bar', bar.offsetHeight + 'px'))
  observer.observe(bar)
  cleanup(() => {
    observer.disconnect()
    root.removeProperty('--sf-bottom-bar')
  })
}, { flush: 'post' })

const inCart = computed(() => cart.subtotal(channelId.value, currency.value))
const code = useStorefrontDiscount(
  () => [...cart.linesFor(channelId.value), ...ordered.value.map((row) => ({ productId: row.product.id, sku: row.sku, price: unitOf(row), qty: qtyOf(row) }))],
  () => sum([total.value, inCart.value], currency.value),
)
const minOrder = computed(() => storefront.trade.settings.value.minOrder)
const minimum = computed(() => minOrderAmount(minOrder.value, currency.value))
const shortfall = computed(() => minOrderShortfall(code.payable.value, minOrder.value))

// ── A list, pasted or kept ───────────────────────────────────────────

const pasting = ref(false)
const saving = ref(false)
function usePasted(items: { row: { key: string }; qty: number }[]): void {
  quantities.value = { ...quantities.value, ...Object.fromEntries(items.map(({ row, qty }) => [row.key, qty])) }
  find.value = ''
  storefront.announce(`${items.length} ${items.length === 1 ? 'product is' : 'products are'} in the order. Add to cart when you are ready.`)
}

// ── Adding ───────────────────────────────────────────────────────────

const nothing = ref(false)
const nothingLine = ref<HTMLElement | null>(null)

async function addAll(): Promise<void> {
  const wrong = rows.value.findIndex((row) => problems.value[row.key])
  if (wrong >= 0) {
    // The search may have hidden the row.
    if (!shown.value.includes(rows.value[wrong]!)) find.value = ''
    await nextTick()
    return void document.getElementById(`sf-qo-qty-${rows.value[wrong]!.key}`)?.focus()
  }
  if (!ordered.value.length) {
    nothing.value = true
    await nextTick()
    return void nothingLine.value?.focus()
  }
  for (const row of ordered.value) cart.add(channelId.value, row.product, qtyOf(row), row.variant ? { variant: row.variant } : undefined)
  storefront.announce(`Added ${units.value} ${units.value === 1 ? 'item' : 'items'} to your cart.`)
  await router.push(storefront.link('/cart-page'))
}
</script>

<template>
  <div class="sf-qo">
    <!-- ── An approved trade buyer ──────────────────────────────── -->
    <template v-if="buyer">
      <div class="sf-qo__head">
        <h1 class="sf-page-title">Quick order</h1>
        <p class="sf-muted">
          Type a quantity beside everything you need, then add it all to your cart.<template v-if="tradePriced"> Prices are the trade prices for {{ buyer.company.name }}{{ exTax ? `, ${exTax}` : '' }}.</template>
          <template v-if="minimum"> Trade orders start at {{ formatMoney(minimum) }}.</template>
        </p>
      </div>

      <p v-if="!rows.length" class="sf-qo__empty">This store has nothing to order yet.</p>

      <form v-else class="sf-qo__form" novalidate @submit.prevent="addAll">
        <div class="sf-qo__find">
          <label for="sf-qo-find" class="sf-qo__sr">Find a product by {{ codeName }} or name</label>
          <input id="sf-qo-find" v-model="find" class="sf-input" type="search" autocomplete="off" :placeholder="`Find by ${codeName} or name`">
          <button type="button" class="sf-button sf-button--secondary" @click="pasting = true">Paste a list</button>
          <p class="sf-muted sf-qo__found" role="status">{{ find.trim() ? `Showing ${shown.length} of ${rows.length}` : '' }}</p>
        </div>
        <!-- Wider than a phone: scrolls sideways inside its own region, which a keyboard can reach. -->
        <div class="sf-qo__scroll" role="region" aria-labelledby="sf-qo-caption" tabindex="0">
          <table class="sf-qo__table">
            <caption id="sf-qo-caption" class="sf-qo__sr">Products you can order, with your {{ tradePriced ? 'trade price' : 'price' }} and a quantity for each</caption>
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Option</th>
                <th scope="col">{{ codeName === 'SKU' ? 'SKU' : 'Part number' }}</th>
                <th scope="col" class="sf-qo__num">{{ tradePriced ? 'Trade price' : 'Price' }}<span v-if="exTax" class="sf-qo__ex">{{ exTax }}</span></th>
                <th scope="col">Quantity</th>
                <th scope="col" class="sf-qo__num">Line total</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in shown" :key="row.key" :class="{ 'is-out': !row.inStock }">
                <th scope="row" class="sf-qo__name">
                  <StorefrontAnchor :href="`/products/${productHandle(row.product)}`">{{ row.name }}</StorefrontAnchor>
                  <span v-if="row.terms" class="sf-qo__facts"><span v-for="fact in factsOf(row)" :key="fact">{{ fact }}</span></span>
                </th>
                <td>{{ optionOf(row) || '—' }}</td>
                <td class="sf-qo__sku">{{ row.sku }}</td>
                <td class="sf-qo__num">
                  {{ formatMoney(asMoney(unitOf(row))) }}
                  <s v-if="row.retailPrice" class="sf-qo__was"><span class="sf-qo__sr">Usual price </span>{{ formatMoney(asMoney(row.retailPrice)) }}</s>
                </td>
                <td>
                  <input
                    :id="`sf-qo-qty-${row.key}`"
                    v-model.number="quantities[row.key]"
                    class="sf-input sf-qo__qty"
                    type="number"
                    inputmode="numeric"
                    min="0"
                    :max="MAX_QTY"
                    step="1"
                    placeholder="0"
                    :disabled="!row.inStock"
                    :aria-label="`Quantity of ${nameOf(row)}`"
                    :aria-invalid="!!problems[row.key]"
                    :aria-describedby="problems[row.key] ? `sf-qo-why-${row.key}` : undefined"
                    @input="nothing = false"
                  >
                  <span v-if="!row.inStock" class="sf-qo__out">Out of stock</span>
                  <span v-else-if="problems[row.key]" :id="`sf-qo-why-${row.key}`" class="sf-field__error sf-qo__why" role="status">{{ problems[row.key] }}</span>
                </td>
                <td class="sf-qo__num sf-qo__line">{{ qtyOf(row) ? formatMoney(lineTotal(row)) : '—' }}</td>
              </tr>
              <tr v-if="!shown.length">
                <td colspan="6" class="sf-qo__none">Nothing matches “{{ find.trim() }}”. <button type="button" class="sf-qo__clear" @click="find = ''">Show everything</button></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div ref="orderBar" class="sf-qo__foot">
          <dl class="sf-qo__sums">
            <div class="sf-qo__total"><dt>Order total{{ exTax ? ` ${exTax}` : '' }} · {{ units }} {{ units === 1 ? 'item' : 'items' }}</dt><dd>{{ formatMoney(total) }}</dd></div>
            <div v-if="inCart.amount" class="sf-muted"><dt>Already in your cart</dt><dd>{{ formatMoney(inCart) }}</dd></div>
            <div v-if="code.discount.value" class="sf-muted"><dt>Discount · {{ code.label.value }}</dt><dd>−{{ formatMoney(code.discount.value.amount) }}</dd></div>
          </dl>
          <!-- Always on the page, so the amount still missing is said as quantities change. -->
          <div role="status">
            <p v-if="shortfall && minimum" class="sf-qo__min">
              <v-icon size="18" aria-hidden="true">circle-alert</v-icon>
              <span>Trade orders start at {{ formatMoney(minimum) }}. Add {{ formatMoney(shortfall) }} more to check out.</span>
            </p>
          </div>
          <p v-if="nothing" ref="nothingLine" class="sf-qo__alert" role="alert" tabindex="-1">
            <v-icon size="18" aria-hidden="true">circle-alert</v-icon>
            <span>Type a quantity for at least one product first.</span>
          </p>
          <button v-if="ordered.length" type="button" class="sf-button sf-button--secondary" @click="saving = true">Save as a list</button>
          <button type="submit" class="sf-button sf-qo__add">Add to cart</button>
        </div>
      </form>
      <StorefrontPasteList v-model="pasting" @use="usePasted" />
      <StorefrontSaveList v-model="saving" :lines="ordered.map((row) => lineOfRow(row, qtyOf(row)))" />
    </template>

    <!-- ── Everyone else ────────────────────────────────────────── -->
    <section v-else class="sf-qo__state" aria-labelledby="sf-qo-closed">
      <h1 id="sf-qo-closed" class="sf-page-title">Quick order</h1>
      <p>Quick order is for approved business accounts: one page to order everything a business needs, at its trade prices.</p>
      <p v-if="signedIn" class="sf-muted">You are signed in as {{ signedIn }}, which has no approved business account on this store.</p>
      <div class="sf-qo__actions">
        <StorefrontAnchor v-if="storefront.trade.settings.value.enabled" href="/trade/apply" class="sf-button">Apply for a business account</StorefrontAnchor>
        <StorefrontAnchor href="/account" class="sf-button sf-button--secondary">{{ signedIn ? 'Go to your account' : 'Sign in' }}</StorefrontAnchor>
      </div>
    </section>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. A table in the theme's
   own text, dividers and controls; every painted note sets its own text colour. */
.sf-qo {
  max-width: var(--sf-measure, 1200px);
  margin: 0 auto;
  padding: 40px var(--sf-gutter, 24px) 0;
}

/* A theme on the sections drawing sets its headings' weight and case (a serif at its
   own weight); every other theme keeps the bold title it always had. */
.sf-page-title {
  font-weight: var(--sf-heading-weight, 700);
  text-transform: var(--sf-heading-case, none);
}

.sf-qo__head {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 720px;
  margin: 0 auto 32px;
  text-align: center;
}

.sf-qo__head p,
.sf-qo__empty {
  margin: 0;
}

.sf-qo__empty {
  text-align: center;
}

.sf-qo__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.sf-qo__find {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  margin-bottom: 16px;
}

.sf-qo__find .sf-input {
  flex: 1 1 280px;
  max-width: 420px;
}

.sf-qo__found {
  margin: 0;
  min-height: 20px;
  font-size: 14px;
  line-height: 20px;
}

.sf-qo__none {
  padding: 24px 12px;
  text-align: center;
}

.sf-qo__clear {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.sf-qo__clear:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-qo__scroll {
  overflow-x: auto;
}

.sf-qo__scroll:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-qo__table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
  font-size: 14px;
  line-height: 20px;
}

.sf-qo__table th,
.sf-qo__table td {
  padding: 12px;
  border-bottom: 1px solid var(--sf-divider, #f0f0f0);
  text-align: left;
  vertical-align: middle;
}

.sf-qo__table thead th {
  color: var(--sf-muted, #5f5f5f);
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}

.sf-qo__name {
  font-size: 15px;
  font-weight: 600;
}

.sf-qo__sku,
.sf-qo__num {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* "ex GST" under the price column's name. */
.sf-qo__ex {
  display: block;
  font-weight: 400;
}

.sf-qo__table .sf-qo__num {
  text-align: right;
}

.sf-qo__facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--mp-space-12);
  color: var(--sf-muted, #5f5f5f);
  font-size: var(--mp-fontSize-13);
  font-weight: 400;
  font-variant-numeric: tabular-nums;
}

.sf-qo__was {
  display: block;
  color: var(--sf-muted, #5f5f5f);
  font-size: 13px;
}

.sf-qo__line {
  font-weight: 600;
}

.sf-qo__qty {
  width: 88px;
  height: 44px;
  text-align: center;
}

.sf-qo__qty:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.sf-qo__out {
  display: block;
  margin-top: 4px;
  color: var(--sf-muted, #5f5f5f);
  font-size: 13px;
}

.sf-qo__why {
  display: block;
  max-width: 180px;
  margin-top: 4px;
}

.sf-qo__foot {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  margin-top: var(--mp-space-24);
}

.sf-qo__foot p {
  margin: 0;
}

.sf-qo__sums {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: min(100%, 320px);
  margin: 0;
  font-variant-numeric: tabular-nums;
}

.sf-qo__sums div {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  font-size: 14px;
}

.sf-qo__sums dd {
  margin: 0;
  white-space: nowrap;
}

.sf-qo__sums .sf-qo__total {
  font-size: 18px;
  font-weight: 700;
}

/* Below the minimum, and nothing typed: each on its own fill and text, so it reads on any theme. */
.sf-qo__min,
.sf-qo__alert {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: var(--sf-corner, 8px);
  font-size: 14px;
  line-height: 20px;
}

.sf-qo__min {
  background: #fff1cc;
  color: #6b4300;
}

.sf-qo__alert {
  background: #fdecea;
  color: #8a1c13;
}

.sf-qo__alert:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

.sf-qo__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  max-width: 560px;
  margin: 0 auto;
  text-align: center;
}

.sf-qo__state p {
  margin: 0;
}

.sf-qo__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

@media (max-width: 640px) {
  .sf-qo {
    padding-top: 24px;
  }

  .sf-qo__foot {
    align-items: stretch;
  }
}

.sf-qo__foot {
  position: sticky;
  bottom: 0;
  z-index: 2;
  padding: var(--mp-space-16);
  padding-bottom: calc(var(--mp-space-16) + env(safe-area-inset-bottom));
  border-block-start: 1px solid var(--sf-divider);
  background: var(--sf-bg, var(--sf-bg-fallback));
  box-shadow: var(--mp-shadow-md);
  gap: var(--mp-space-8);
}
.sf-qo__foot > :empty { display: none; }
.sf-qo__foot .sf-qo__sums { min-width: 0; }
.sf-qo__input, .sf-qo__table input { scroll-margin-bottom: var(--sf-bottom-bar, 0px); }
@media (min-width: 701px) {
  .sf-qo__foot { flex-flow: row wrap; align-items: center; justify-content: space-between; }
  .sf-qo__foot [role=status] { flex: 1 1 30%; }
  .sf-qo__add { margin-inline-start: auto; }
}
</style>
