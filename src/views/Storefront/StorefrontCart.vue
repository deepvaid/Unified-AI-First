<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { minOrderAmount, minOrderShortfall } from '@/b2b/ordering'
import { useCommerceStore } from '@/stores/useCommerce'
import { cheaperFrom, nextQty, previousQty } from '@/b2b/quantity'
import type { PriceStep } from '@/b2b/quantity'
import { MAX_QTY, pricedOf, stockProblems, unitsToSell } from '@/storefront/cart'
import { lineDetailText, lineImage, lineProductQuery, lineVariantText, withQuery } from '@/storefront/shopperOrders'
import { lineKey, lineTotal, useStorefrontCartStore } from '@/stores/useStorefrontCart'
import { deliveryText } from '@/subscriptions/contracts'
import { recurringCharges, renewsAsLine } from '@/subscriptions/plans'
import type { CartLine } from '@/stores/useStorefrontCart'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontDiscountCode from './StorefrontDiscountCode.vue'
import StorefrontExpressButtons from './StorefrontExpressButtons.vue'
import StorefrontLineText from './StorefrontLineText.vue'
import StorefrontPricesHidden from './StorefrontPricesHidden.vue'
import StorefrontStoreChanged from './StorefrontStoreChanged.vue'
import type { QuoteLine } from '@/b2b/quotes'
import StorefrontAskApproval from './StorefrontAskApproval.vue'
import StorefrontAskQuote from './StorefrontAskQuote.vue'
import StorefrontSaveList from './StorefrontSaveList.vue'
import { taxAdded, taxAmount, taxLabel } from '@/b2b/tax'
import { add } from '@/maropay/money'
import { useStorefrontDiscount } from './storefrontDiscount'
import { STOREFRONT } from './storefrontContext'
import { CATEGORY_ICONS, productHandle, storefrontProducts } from './storefrontCatalog'

// The storefront cart (/cart-page): its lines, the totals, and the ways to pay
// the store offers — Checkout, plus express buttons when the merchant shows them
// (the accepted marks are in the footer). A line bought in a size or colour says
// which ("Size M · Black") and shows that colour's photo; changing its quantity
// keeps it (src/storefront/shopperOrders.ts). On a store that sells parts a line
// also names the part number and the vehicle it fit ("Front · Part # TQ-BRK-4471 ·
// Fits 2019 Ford F-150").
// The empty state's wording is the real page's; a theme on the sections drawing
// says it in sentence case and leads to the whole catalogue.
// When the store changed under the shopper (a theme applied, the store restored),
// the cart was emptied, and a notice above it says so and names what went.
// An approved trade buyer's lines are at their trade prices (the layout keeps them
// so); below the store's minimum order the summary says how much is missing and
// Checkout waits. After "Order again", a note names what could not be put back.
// A quantity the cart may not hold (more than is in stock, or 99) is lowered and the line
// says why; a cart that already holds more than the stock says so, and Checkout waits.
// A line on a plan that renews as another product (a starter kit, then refills) says
// what each later delivery sends and costs; "Then every 3 months" charges that.
// On a store that shows prices to approved trade buyers only, everyone else gets a short
// note in place of the cart, asking them to sign in or apply (StorefrontPricesHidden);
// the lines stay kept, for when they sign in as an approved buyer.

const router = useRouter()
const storefront = inject(STOREFRONT)!
const commerce = useCommerceStore()
const cart = useStorefrontCartStore()

const channelId = computed(() => storefront.channel.value.id)
const currency = computed(() => storefront.currency.value)
const lines = computed(() => cart.linesFor(channelId.value))
const subtotal = computed(() => cart.subtotal(channelId.value, currency.value))
// A campaign's code, when the store has one running. It lowers this order only.
const code = useStorefrontDiscount(() => lines.value, () => subtotal.value)
/** What the goods come to after the code: what a trade minimum is measured against. */
const goods = computed(() => code.payable.value)
const tax = computed(() => storefront.trade.taxOn(goods.value))
const total = computed(() => add(goods.value, taxAdded(tax.value, currency.value)))
const offer = computed(() => storefront.offerFor(total.value))
/** What a subscription line charges again, and how often. */
const recurring = computed(() => recurringCharges(lines.value, (line) => lineTotal(line, currency.value)))

const formatMoney = storefront.formatMoney
/** False on a store that shows prices to approved trade buyers only, for everyone else. */
const pricesShown = computed(() => storefront.trade.pricesShown.value)

// ── Trade ────────────────────────────────────────────────────────────
const minOrder = computed(() => (storefront.trade.buyer.value ? storefront.trade.settings.value.minOrder : 0))
/** How much more an approved trade buyer's order needs before it reaches the store's minimum; null when it is there. */
const shortfall = computed(() => (lines.value.length ? minOrderShortfall(goods.value, minOrder.value) : null))
const minimum = computed(() => minOrderAmount(minOrder.value, currency.value))

// ── A business buyer's other two ways on: a quote for what is here, or a list of it ──
const asking = ref(false)
const saving = ref(false)
const approving = ref(false)
const askWhy = computed(() => storefront.trade.asks(total.value, formatMoney))
const quoteLines = computed<QuoteLine[]>(() => lines.value.map((line) => ({ productId: line.productId, name: line.name, sku: line.sku, qty: line.qty, price: line.price, ...(line.variantId !== undefined && { variantId: line.variantId, option: line.variantTitle }) })))
const keptLines = computed(() => lines.value.map(({ productId, variantId, qty }) => ({ productId, qty, ...(variantId !== undefined && { variantId }) })))

// ── Order again ──────────────────────────────────────────────────────
/** What "Order again" could not put back (StorefrontOrder): said here once, gone when the shopper leaves the cart. */
const unavailable = computed(() => cart.unavailableFor(channelId.value))
/** What signing in as a trade buyer took out because it is sold on a subscription only (StorefrontLayout): said here once too. */
const planOnly = computed(() => cart.planOnlyFor(channelId.value))
/** What signing in as a trade buyer lowered: a subscription and a one-time line of an item, now one line of more than a cart holds. */
const cut = computed(() => cart.cutFor(channelId.value))
/** The lines "Order again" put back with fewer than that order had, each with why. */
const lowered = computed(() => cart.loweredFor(channelId.value))
// Leaving the store takes its channel away before this page goes, so the id is read now.
const openedOn = channelId.value
onBeforeUnmount(() => {
  cart.noteUnavailable(openedOn, [])
  cart.dismissBoughtOnce(openedOn)
})

function iconFor(line: CartLine): string {
  const category = commerce.products.find((p) => p.id === line.productId)?.category
  return (category && CATEGORY_ICONS[category]) || 'package'
}

/** As this shopper is shown them: with the prices by quantity of a price list that fits them. */
const sold = computed(() => storefrontProducts(commerce.products, channelId.value))
function productOf(line: CartLine) {
  return sold.value.find((p) => p.id === line.productId) ?? commerce.products.find((p) => p.id === line.productId)
}
const termsOf = (line: CartLine) => (line.plan ? undefined : pricedOf(sold.value, line)?.terms)
/** "Buy 48 to pay $5.40 each": the next quantity that makes each one cheaper, while the cart can hold it. */
function cheaper(line: CartLine): PriceStep | null {
  const terms = termsOf(line)
  const next = terms && cheaperFrom(terms, line.qty)
  return next && next.from <= Math.min(MAX_QTY, unitsToSell(productOf(line), line.variantId)) ? next : null
}
const asMoney = (price: string) => lineTotal({ price, qty: 1 }, currency.value)

function imageFor(line: CartLine): string | undefined {
  return lineImage(productOf(line), line)
}

/** "Size M · Black"; empty for a product without a choice. */
function variantOf(line: CartLine): string {
  return lineVariantText(productOf(line), line)
}

/** Everything under the line's name: its variant, and on a store that sells parts its number and vehicle. */
function detailOf(line: CartLine): string {
  return lineDetailText(productOf(line), line, { partNumber: storefront.sellsParts.value })
}

/** The product's page, opened on the line's size and colour. */
function hrefOf(line: CartLine): string {
  return withQuery(`/products/${productHandle({ name: line.name, id: line.productId })}`, lineProductQuery(productOf(line), line))
}

/**
 * A line as its buttons name it: the same product bought once and on a plan are two
 * lines, and so are two sizes of a shirt; they must not sound alike.
 */
function nameOf(line: CartLine): string {
  const variant = variantOf(line)
  const name = variant ? `${line.name}, ${variant}` : line.name
  return line.plan ? `${name}, ${line.plan.name}` : name
}

const root = ref<HTMLElement | null>(null)
const title = ref<HTMLElement | null>(null)

/** The note about a store change goes, so the keyboard moves to the page's heading. */
function dismissChanged(): void {
  title.value?.focus()
}

/**
 * Takes a line out. Its row goes, so the keyboard moves to the next line's name (the
 * new last one when it was the last), or to the page's heading once the cart is empty,
 * and what went is said.
 */
async function removeLine(line: CartLine, index: number): Promise<void> {
  const name = nameOf(line)
  cart.remove(channelId.value, lineKey(line))
  await nextTick()
  const names = root.value?.querySelectorAll<HTMLElement>('.sf-cart__name') ?? []
  ;(names[Math.min(index, names.length - 1)] ?? title.value)?.focus()
  storefront.announce(`Removed ${name}.`)
}

// ── How many ─────────────────────────────────────────────────────────
/** Why each line cannot be paid for as it is (it holds more than is in stock now, or is not whole packs); empty when it can. */
const problems = computed(() => stockProblems(lines.value, sold.value))
const overStock = computed(() => problems.value.some(Boolean))
/** Why the line changed last holds fewer than asked for. */
const limited = ref<{ key: string; why: string } | null>(null)
function limitOf(line: CartLine, index: number): string {
  return problems.value[index] || (limited.value?.key === lineKey(line) ? limited.value.why : '')
}

/** Below 1 the line goes, as with its bin. */
function setQty(line: CartLine, index: number, value: number): void {
  if (value < 1) return void removeLine(line, index)
  const why = cart.setQty(channelId.value, lineKey(line), value, productOf(line))
  limited.value = why ? { key: lineKey(line), why } : null
  if (why) storefront.announce(`${nameOf(line)}: ${why}`)
}

/** One up or down: by whole packs where the line is sold in them. Nothing below the smallest order takes the line out. */
function nudge(line: CartLine, index: number, way: 1 | -1): void {
  const terms = termsOf(line)
  const to = terms ? (way > 0 ? nextQty : previousQty)(terms, line.qty) : line.qty + way
  if (to !== null) setQty(line, index, to)
  else if (way < 0) void removeLine(line, index)
}

/** A typed quantity. A blank box goes back to what the line holds, and the box shows what was kept. */
function typedQty(line: CartLine, index: number, box: HTMLInputElement): void {
  if (box.value.trim()) setQty(line, index, Number(box.value))
  box.value = String(line.qty)
}

function checkout(express?: string): void {
  void router.push({ path: storefront.link('/checkout'), query: express ? { express } : {} })
}
</script>

<template>
  <div ref="root" class="sf-cart">
    <h1 ref="title" class="sf-page-title sf-cart__title" tabindex="-1">Cart</h1>

    <StorefrontStoreChanged @dismissed="dismissChanged" />

    <StorefrontPricesHidden v-if="!pricesShown" centered class="sf-cart__hidden" />

    <p v-if="pricesShown && unavailable.length" class="sf-cart__note" role="status">
      <v-icon size="18" aria-hidden="true">info</v-icon>
      <span>{{ unavailable.length === 1 ? 'One item from that order is' : 'Some items from that order are' }} no longer available, so we left {{ unavailable.length === 1 ? 'it' : 'them' }} out: {{ unavailable.join(', ') }}.</span>
    </p>
    <p v-if="pricesShown && lowered.length" class="sf-cart__note" role="status">
      <v-icon size="18" aria-hidden="true">info</v-icon>
      <span>We couldn’t add as many as that order had. {{ lowered.join(' ') }}</span>
    </p>
    <p v-if="pricesShown && planOnly.length" class="sf-cart__note" role="status">
      <v-icon size="18" aria-hidden="true">info</v-icon>
      <span>{{ planOnly.join(', ') }} {{ planOnly.length === 1 ? 'is' : 'are' }} sold on a subscription only, so {{ planOnly.length === 1 ? 'it' : 'they' }} can’t be bought with a business account; we took {{ planOnly.length === 1 ? 'it' : 'them' }} out of your cart.</span>
    </p>

    <p v-if="pricesShown && cut.length" class="sf-cart__note" role="status">
      <v-icon size="18" aria-hidden="true">info</v-icon>
      <span>A business account buys without a subscription, so your subscription and one-time items are now one line. {{ MAX_QTY }} is the most of one item, so we lowered {{ cut.join(', ') }}.</span>
    </p>

    <div v-if="pricesShown && !lines.length" class="sf-cart__empty">
      <template v-if="storefront.sectionsDrawing.value">
        <p class="sf-cart__empty-title">Your cart is empty</p>
        <StorefrontAnchor href="/collections/all" class="sf-button">Start shopping</StorefrontAnchor>
      </template>
      <template v-else>
        <p class="sf-cart__empty-title">Your Shopping Cart is Empty!</p>
        <StorefrontAnchor href="/" class="sf-button">Start Shopping!</StorefrontAnchor>
      </template>
    </div>

    <div v-else-if="pricesShown" class="sf-cart__layout">
      <section class="sf-cart__lines" aria-label="Items in your cart">
        <ul>
          <li v-for="(line, index) in lines" :key="lineKey(line)" class="sf-cart__line">
            <span class="sf-cart__thumb" aria-hidden="true">
              <img v-if="imageFor(line)" :src="imageFor(line)" alt="" class="sf-cart__image">
              <v-icon v-else size="28">{{ iconFor(line) }}</v-icon>
            </span>
            <div class="sf-cart__item">
              <StorefrontAnchor :href="hrefOf(line)" class="sf-cart__name">{{ line.name }}</StorefrontAnchor>
              <StorefrontLineText v-if="detailOf(line)" :text="detailOf(line)" :unbroken="storefront.sellsParts.value" class="sf-cart__variant" :class="{ 'sf-cart__variant--part': storefront.sellsParts.value }" />
              <span v-if="line.plan" class="sf-cart__plan">{{ line.plan.name }} · {{ deliveryText({ qty: line.qty, plan: line.plan }) }}</span>
              <span v-if="line.plan?.renewsAs" class="sf-cart__plan">{{ renewsAsLine(line.plan.renewsAs, currency, formatMoney, line.qty) }}</span>
              <span class="sf-muted">{{ formatMoney(lineTotal({ price: line.price, qty: 1 }, currency)) }} {{ line.plan ? (line.plan.renewsAs ? 'first delivery' : 'per delivery') : 'each' }}{{ storefront.trade.exTax.value ? `, ${storefront.trade.exTax.value}` : '' }}</span>
              <button v-if="cheaper(line)" type="button" class="sf-cart__cheaper" @click="setQty(line, index, cheaper(line)!.from)">Buy {{ cheaper(line)!.from }} to pay {{ formatMoney(asMoney(cheaper(line)!.price)) }} each</button>
              <span v-if="limitOf(line, index)" :id="`sf-cart-limit-${index}`" class="sf-field__error">{{ limitOf(line, index) }}</span>
            </div>
            <div class="sf-qty sf-qty--sm" role="group" :aria-label="`Quantity of ${nameOf(line)}`">
              <button type="button" :aria-label="`Decrease quantity of ${nameOf(line)}`" @click="nudge(line, index, -1)">
                <v-icon size="14">minus</v-icon>
              </button>
              <input
                :value="line.qty"
                type="number"
                inputmode="numeric"
                min="1"
                aria-label="Quantity"
                :aria-invalid="!!problems[index]"
                :aria-describedby="limitOf(line, index) ? `sf-cart-limit-${index}` : undefined"
                @change="typedQty(line, index, $event.target as HTMLInputElement)"
              >
              <button type="button" :aria-label="`Increase quantity of ${nameOf(line)}`" @click="nudge(line, index, 1)">
                <v-icon size="14">plus</v-icon>
              </button>
            </div>
            <span class="sf-cart__total">{{ formatMoney(lineTotal(line, currency)) }}</span>
            <button type="button" class="sf-icon-btn" :aria-label="`Remove ${nameOf(line)}`" @click="removeLine(line, index)">
              <v-icon size="18">trash-2</v-icon>
            </button>
          </li>
        </ul>
        <StorefrontAnchor href="/collections/all" class="sf-cart__continue">
          <v-icon size="16">arrow-left</v-icon> Continue shopping
        </StorefrontAnchor>
      </section>

      <aside class="sf-cart__summary" aria-label="Order summary">
        <dl class="sf-cart__sums" :class="{ 'sf-cart__sums--sections': storefront.sectionsDrawing.value }">
          <div><dt>Subtotal{{ storefront.trade.exTax.value ? `, ${storefront.trade.exTax.value}` : '' }}</dt><dd>{{ formatMoney(subtotal) }}</dd></div>
          <div><dt>Shipping</dt><dd>Free</dd></div>
          <div v-if="code.discount.value" class="sf-cart__discount">
            <dt>Discount · {{ code.label.value }}</dt><dd>−{{ formatMoney(code.discount.value.amount) }}</dd>
          </div>
          <div v-if="tax && !tax.included" class="sf-cart__tax">
            <dt>{{ taxLabel(tax) }}</dt><dd>{{ tax.exempt ? 'None' : formatMoney(taxAmount(tax, currency)) }}</dd>
          </div>
          <div class="sf-cart__grand"><dt>Total</dt><dd>{{ formatMoney(total) }}</dd></div>
          <div v-for="charge in recurring" :key="charge.interval" class="sf-cart__recurring">
            <dt>Then {{ charge.interval }}</dt><dd>{{ formatMoney(charge.amount) }}</dd>
          </div>
        </dl>
        <p v-if="tax?.included" class="sf-cart__code-note sf-muted">Includes {{ formatMoney(taxAmount(tax, currency)) }} {{ tax.label }}.</p>
        <p v-else-if="tax?.exempt" class="sf-cart__code-note sf-muted">Your company buys without tax<template v-if="tax.exempt.number">, by certificate <span class="text-no-wrap">{{ tax.exempt.number }}</span></template>.</p>
        <p v-else-if="storefront.trade.taxChecking.value" class="sf-cart__code-note sf-muted">We are checking your tax certificate. Until then we add tax.</p>
        <StorefrontDiscountCode
          v-if="code.offered.value || code.applied.value"
          v-model:typed="code.typed.value"
          id-prefix="sf-cart"
          :applied="code.discount.value ? code.applied.value : ''"
          :problem="code.notice.value"
          :saving="code.discount.value ? formatMoney(code.discount.value.amount) : ''"
          @apply="code.apply"
          @remove="code.remove"
        />
        <p v-if="code.discount.value && recurring.length" class="sf-cart__code-note sf-muted">The code lowers this order. Later deliveries are charged at the plan’s price.</p>
        <p v-if="offer.payIn4.labels.length" class="sf-cart__instalments sf-muted">
          or 4 interest-free payments of {{ formatMoney(offer.payIn4.amount) }} with {{ offer.payIn4.labels.join(' or ') }}
        </p>
        <!-- A trade order below the store's minimum: how much is missing, and Checkout waits for it. -->
        <p v-if="shortfall && minimum" id="sf-cart-min" class="sf-cart__min" role="status">
          <v-icon size="18" aria-hidden="true">circle-alert</v-icon>
          <span>
            Trade orders start at {{ formatMoney(minimum) }}. Add {{ formatMoney(shortfall) }} more to check out.
            <StorefrontAnchor href="/quick-order">Add more with Quick order</StorefrontAnchor>
          </span>
        </p>
        <!-- More than is in stock: the lines say which, and Checkout waits for them. -->
        <p v-if="overStock" id="sf-cart-stock" class="sf-cart__min" role="status">
          <v-icon size="18" aria-hidden="true">circle-alert</v-icon>
          <span>Some items can’t be bought in the quantity you chose. Change them to check out.</span>
        </p>
        <!-- data-sf-clear: the chat launcher on a phone steps aside while it would cover these (StorefrontChat). -->
        <!-- More than the buyer may order by themselves: somebody at their company approves it first. -->
        <template v-if="askWhy">
          <p class="sf-cart__min" role="status"><v-icon size="18" aria-hidden="true">user-check</v-icon><span>{{ askWhy }}</span></p>
          <button type="button" class="sf-button sf-button--block" data-sf-clear :disabled="!!shortfall || overStock" @click="approving = true">Send for approval</button>
        </template>
        <button v-else type="button" class="sf-button sf-button--block" data-sf-clear :disabled="!!shortfall || overStock" :aria-describedby="overStock ? 'sf-cart-stock' : shortfall ? 'sf-cart-min' : undefined" @click="checkout()">
          <v-icon size="16">lock</v-icon> Checkout
        </button>
        <!-- A business buyer may want a price on all of it first, or to keep it for the next time. -->
        <div v-if="storefront.trade.buyer.value && !recurring.length" class="sf-cart__business">
          <button v-if="storefront.trade.can('quotes')" type="button" class="sf-button sf-button--secondary sf-button--block" @click="asking = true">Ask for a quote</button>
          <button type="button" class="sf-cart__keep" @click="saving = true">Save as a list</button>
        </div>
        <!-- Express buttons skip the checkout form, and with it the consent a subscription needs. -->
        <template v-if="offer.express.length && !recurring.length && !shortfall && !overStock && !askWhy">
          <p class="sf-or">or</p>
          <StorefrontExpressButtons :methods="offer.express" data-sf-clear @pick="checkout" />
        </template>
      </aside>
    </div>
    <StorefrontAskQuote v-model="asking" :lines="quoteLines" @asked="cart.clear(channelId)" />
    <StorefrontAskApproval v-model="approving" :lines="quoteLines" :why="askWhy" @asked="cart.clear(channelId)" />
    <StorefrontSaveList v-model="saving" :lines="keptLines" />
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. */
.sf-cart {
  max-width: 1200px;
  margin: 0 auto;
  padding: 40px 24px 0;
}

.sf-cart__title {
  margin-bottom: 40px;
}

/* The heading takes focus only when the last line is removed; no ring for that. */
.sf-cart__title:focus {
  outline: none;
}

/* A theme on the sections drawing sets its headings' weight and case (a serif at its
   own weight); every other theme keeps the bold title it always had. */
.sf-page-title {
  font-weight: var(--sf-heading-weight, 700);
  text-transform: var(--sf-heading-case, none);
}

.sf-cart__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 40px 0;
}

/* In place of the cart, on the empty cart's spacing. */
.sf-cart__hidden {
  padding: 40px 0;
}

.sf-cart__empty-title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
}

.sf-cart__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 380px;
  gap: 48px;
  align-items: start;
}

.sf-cart__lines ul {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--sf-divider, #f0f0f0);
}

.sf-cart__line {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr) auto 96px auto;
  align-items: center;
  gap: 16px;
  padding: 20px 0;
  border-bottom: 1px solid var(--sf-divider, #f0f0f0);
}

.sf-cart__thumb {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  aspect-ratio: 1;
  border-radius: var(--sf-corner, 6px);
  background: linear-gradient(160deg, #f4f4f2 0%, #e6e5e1 100%);
  color: #8a8780;
}

.sf-cart__image {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  object-fit: cover;
}

.sf-cart__item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  font-size: 14px;
}

.sf-cart__name {
  font-size: 15px;
  font-weight: 600;
}

.sf-cart__cheaper {
  align-self: flex-start;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-size: var(--mp-fontSize-13);
  text-align: left;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.sf-cart__plan,
.sf-cart__variant {
  font-size: 13px;
  font-weight: 500;
}

.sf-cart__variant--part {
  font-variant-numeric: tabular-nums;
}

.sf-cart__total {
  text-align: right;
  font-weight: 600;
}

.sf-cart__continue {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 20px;
  font-size: 14px;
}

.sf-cart__summary {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 24px;
  border-radius: var(--sf-corner, 8px);
  background: var(--sf-surface, #f7f7f5);
}

.sf-cart__sums {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
}

.sf-cart__sums div {
  display: flex;
  justify-content: space-between;
}

.sf-cart__sums dd {
  margin: 0;
}

/* On the sections drawing an amount stays whole: "−$19.60", never "−" over "$19.60". */
.sf-cart__sums--sections div {
  gap: 16px;
}

.sf-cart__sums--sections dd {
  white-space: nowrap;
}

.sf-cart__grand {
  padding-top: 12px;
  border-top: 1px solid #e3e3e0;
  font-size: 18px;
  font-weight: 700;
}

.sf-cart__recurring {
  font-size: 14px;
  color: var(--sf-muted, #5f5f5f);
}

.sf-cart__discount {
  font-weight: 600;
}

.sf-cart__business {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.sf-cart__keep {
  min-height: 24px;
  font-size: 14px;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.sf-cart__keep:focus-visible {
  outline: 2px solid var(--sf-focus, #2563eb);
  outline-offset: 2px;
}

.sf-cart__code-note {
  margin: -6px 0 0;
  font-size: 13px;
}

.sf-cart__instalments {
  margin: -8px 0 0;
  font-size: 13px;
}

/* What "Order again" left out, above the cart, on the theme's quiet surface. */
.sf-cart__note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 0 0 32px;
  padding: 14px 16px;
  border: 1px solid var(--sf-divider, #e3e3e0);
  border-radius: var(--sf-corner, 8px);
  background: var(--sf-surface, #f7f7f5);
  color: var(--sf-text, #121011);
  font-size: 15px;
  line-height: 22px;
}

/* A trade order below the minimum: its own fill and text, so it reads on any theme. */
.sf-cart__min {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 0;
  padding: 12px 14px;
  border-radius: var(--sf-corner, 8px);
  background: #fff1cc;
  color: #6b4300;
  font-size: 14px;
  line-height: 20px;
}

.sf-cart__min a {
  color: inherit;
  text-decoration: underline;
}

@media (max-width: 900px) {
  .sf-cart__layout {
    grid-template-columns: 1fr;
    gap: 32px;
  }

  .sf-cart__line {
    grid-template-columns: 56px minmax(0, 1fr) auto;
    grid-template-areas: 'thumb item remove' 'thumb qty total';
    row-gap: 12px;
  }

  .sf-cart__thumb { grid-area: thumb; width: 56px; }
  .sf-cart__item { grid-area: item; }
  .sf-cart__line .sf-qty { grid-area: qty; justify-self: start; }
  .sf-cart__total { grid-area: total; }
  .sf-cart__line .sf-icon-btn { grid-area: remove; }
}
</style>
