<script setup lang="ts">
import { computed, inject, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { companyOrders, manages } from '@/b2b/accounts'
import { invoiceStanding } from '@/b2b/invoices'
import { localDateKey } from '@/maropay/model'
import { useCommerceStore } from '@/stores/useCommerce'
import type { Order, OrderLineItem } from '@/stores/useCommerce'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { lineProduct } from '@/storefront/cart'
import { shopperOrderStatus } from '@/storefront/orderStatus'
import { lineDetailText, lineImage, orderParam, orderSums, ordersOfShopper, placedOn } from '@/storefront/shopperOrders'
import type { SubscriptionContract } from '@/subscriptions/contracts'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontLineText from './StorefrontLineText.vue'
import StorefrontOrderStatus from './StorefrontOrderStatus.vue'
import StorefrontBusinessNav from './StorefrontBusinessNav.vue'
import StorefrontSignIn from './StorefrontSignIn.vue'
import StorefrontSubscriptionCard from './StorefrontSubscriptionCard.vue'
import type { SubscriptionQuestion } from './StorefrontSubscriptionCard.vue'
import StorefrontTradeStatus from './StorefrontTradeStatus.vue'
import { STOREFRONT } from './storefrontContext'
import { CATEGORY_ICONS, collectionsOf } from './storefrontCatalog'

// The shopper's own page (/account): sign in, then their subscriptions on this
// store, when it sells them, and their orders here. Each subscription is a card
// (StorefrontSubscriptionCard) with what the shopper may do to it: order now, skip
// any of the next three orders, pause or resume, change plan, quantity or address,
// cancel with a reason, or pay again after a declined payment, as far as the
// store's self-service settings allow. The page keeps one question open across the
// cards and says what happened. The same subscriptions, and the same rules, are
// behind the admin's Commerce › Subscriptions › Subscribers, so a change here shows
// there at once. Each order opens its own page (account/orders/:number, StorefrontOrder.vue).
//
// Sign-in is mocked (StorefrontSignIn): an email, then a code, and any six digits
// are accepted. A checkout signs its shopper in, so the confirmation's links come
// straight here.
//
// On a store that takes business accounts the sign-in offers "Apply for a business account",
// and a signed-in shopper who applied sees where their application stands
// (StorefrontTradeStatus): they can answer the store's question or withdraw it here.

const storefront = inject(STOREFRONT)!
/** A day the way the store writes dates: "Dec 24, 2026", or "24 Dec 2026" for a store that writes amounts its own way. */
const commerce = useCommerceStore()
const shopper = useStorefrontShopperStore()
const subscriptions = useSubscriptionsStore()
const tradeAccounts = useTradeAccountsStore()

const channelId = computed(() => storefront.channel.value.id)
const email = computed(() => shopper.emailFor(channelId.value))
const formatMoney = storefront.formatExact

// Signing in or out swaps the page under the keyboard: it goes to the new page's heading, or to the form's first field.
const title = ref<HTMLElement | null>(null)
const signInForm = ref<InstanceType<typeof StorefrontSignIn> | null>(null)
async function onSignedIn(): Promise<void> {
  await nextTick()
  title.value?.focus()
}
async function signOut(): Promise<void> {
  shopper.signOut(channelId.value)
  message.value = ''
  open.value = null
  await nextTick()
  signInForm.value?.focus()
}

// ── Subscriptions ────────────────────────────────────────────────────

const mine = computed(() => (email.value ? subscriptions.contractsOf(channelId.value, email.value) : []))
/** Order history is on the demo stores; every other store keeps the subscriptions-only page it had. */
const withOrders = computed(() => storefront.demo.value)
/**
 * A store that sells subscriptions, or a shopper who still holds one here (the store's plans were switched off since).
 * An approved trade buyer is offered no plans (plansOfferedTo), so without a subscription they are not asked to find one;
 * nor is a shopper the store shows no prices to (it shows approved trade buyers only).
 */
const showSubscriptions = computed(() => mine.value.length > 0 || (!storefront.trade.buyer.value && storefront.trade.pricesShown.value
  && (!withOrders.value || subscriptions.plans.some((p) => p.channelId === channelId.value && p.status === 'Active'))))

/** Where "find a subscription" leads: the store's Subscription collection when it has one. */
const shopHref = computed(() =>
  collectionsOf(commerce.products, channelId.value).some((c) => c.handle === 'subscription') ? '/collections/subscription' : '/collections/all')

// One question open at a time across the cards (StorefrontSubscriptionCard), under the subscription it is about.
const open = ref<{ id: string; question: SubscriptionQuestion } | null>(null)
const message = ref('')
const messageLine = ref<HTMLElement | null>(null)

function asking(contract: SubscriptionContract): SubscriptionQuestion | null {
  return open.value?.id === contract.id ? open.value.question : null
}

function setAsking(contract: SubscriptionContract, question: SubscriptionQuestion | null): void {
  open.value = question ? { id: contract.id, question } : null
}

/** Says what happened, where a screen reader hears it and a keyboard lands on it. */
async function done(text: string): Promise<void> {
  open.value = null
  message.value = text
  await nextTick()
  messageLine.value?.focus()
}

// ── Business account ────────────────────────────────────────────────────
// The signed-in shopper's latest application on this store, when they made one.

const application = computed(() => tradeAccounts.applicationsOf(channelId.value, email.value)[0])
const today = (): string => localDateKey(Date.now())

function withdrawApplication(): void {
  if (application.value && tradeAccounts.withdraw(application.value.id)) void done('Your business account application is withdrawn.')
}

// ── Orders ───────────────────────────────────────────────────────────
// Every order the signed-in shopper placed on this store, newest first.

const route = useRoute()
const router = useRouter()
const buyer = storefront.trade.buyer
const admin = computed(() => buyer.value && tradeAccounts.adminFor(buyer.value.company))
/** They buy for several companies: each order is one company's, and the list is that of the one they buy for now. */
const several = computed(() => tradeAccounts.companiesOfBuyer(channelId.value, email.value).length > 1)
const locations = computed(() => tradeAccounts.companies.filter(c => manages(buyer.value, c)))
const companyView = computed(() => buyer.value?.isCompanyAdmin && route.query.orders === 'company')
const po = ref(String(route.query.po ?? ''))
const shop = ref(String(route.query.shop ?? ''))
const filters = computed(() => new URLSearchParams({ orders: 'company', po: po.value, shop: shop.value }).toString())
watch(filters, () => {
  if (companyView.value) void router.replace({ query: { ...route.query, po: po.value || undefined, shop: shop.value || undefined } })
})
const orders = computed(() => companyView.value
  ? companyOrders(commerce.orders, buyer.value, locations.value).filter(o => (!shop.value || shop.value === o.companyId)
    && (o.poNumber ?? '').toLowerCase().includes(po.value.trim().toLowerCase()))
  : ordersOfShopper(commerce.orders, channelId.value, email.value).filter((order) => !several.value || order.companyId === buyer.value?.companyId))
function invoiceText(order: Order) {
  const invoice = tradeAccounts.invoiceFor(channelId.value, order.id)
  return invoice ? invoice.number + ' · ' + invoiceStanding(invoice, today(), order.paymentStatus === 'Refunded') : ''
}
/** Lines a card shows before it says how many more there are. */
const SHOWN_LINES = 3

function productOfLine(line: OrderLineItem) {
  return lineProduct(commerce.products, line)
}

/** "Size M · Sand", or "Front · Part # TQ-BRK-4471 · Fits 2019 Ford F-150" on a store that sells parts. */
function detailOfLine(line: OrderLineItem): string {
  return lineDetailText(productOfLine(line), line, { partNumber: storefront.sellsParts.value || !!line.vehicle })
}

function iconOfLine(line: OrderLineItem): string {
  const category = productOfLine(line)?.category
  return (category && CATEGORY_ICONS[category]) || 'package'
}

function orderHref(order: Order): string {
  return `/account/orders/${orderParam(order.orderNumber)}` + (companyView.value ? '?' + filters.value : '')
}

function placed(order: Order): string {
  return placedOn(order.date, storefront.ownMoneyFormat.value)
}

function itemsText(order: Order): string {
  const count = orderSums(order).count
  return `${count} ${count === 1 ? 'item' : 'items'}`
}

// A subscription that leaves the list (another tab cancelled it) takes its open question with it.
watch(mine, (list) => {
  if (open.value && !list.some((c) => c.id === open.value!.id)) open.value = null
})
</script>

<template>
  <div class="sf-acct" :class="{ 'sf-acct--sections': storefront.sectionsDrawing.value }">
    <!-- ── Sign in ──────────────────────────────────────────────── -->
    <template v-if="!email">
      <StorefrontSignIn ref="signInForm" @signed-in="onSignedIn" />
      <p v-if="storefront.trade.settings.value.enabled" class="sf-acct__trade-apply">
        Buying for a business?
        <StorefrontAnchor href="/trade/apply">Apply for a business account</StorefrontAnchor>
      </p>
    </template>

    <!-- ── Signed in ────────────────────────────────────────────── -->
    <section v-else aria-labelledby="sf-acct-title">
      <StorefrontBusinessNav />
      <div class="sf-acct__head">
        <h1 id="sf-acct-title" ref="title" class="sf-page-title" tabindex="-1">{{ withOrders ? 'Your account' : 'Your subscriptions' }}</h1>
        <p class="sf-acct__who sf-muted">
          Signed in as {{ email }} ·
          <button type="button" class="sf-acct__link" @click="signOut">Sign out</button>
        </p>
      </div>

      <p v-if="message" ref="messageLine" class="sf-acct__message" role="status" tabindex="-1">
        <v-icon size="18" aria-hidden="true">circle-check</v-icon>
        <span>{{ message }}</span>
      </p>

      <section v-if="application || buyer" class="sf-acct__section" aria-labelledby="sf-acct-trade">
        <h2 id="sf-acct-trade" class="sf-acct__section-title">Business account</h2>
        <div v-if="buyer" class="d-flex flex-column align-start ga-2">
          <strong v-if="!buyer.application || buyer.company.parentId">{{ buyer.company.name }}</strong>
          <StorefrontAnchor v-if="buyer.isCompanyAdmin" href="/account/company" class="sf-button sf-button--secondary">Company</StorefrontAnchor>
          <p v-else>{{ admin ? 'Company admin · ' + admin.name : 'Contact the store for help until a company admin is appointed.' }}</p>
          <StorefrontAnchor v-if="!buyer.application" href="/quick-order">Quick order</StorefrontAnchor>
        </div>
        <StorefrontTradeStatus v-if="application && (!buyer || buyer.application)"
          :application="application"
          :settings="storefront.trade.settings.value"
          :today="today()"
          :discount-pct="storefront.trade.discount.value"
          linked
          @withdraw="withdrawApplication"
        />
      </section>

      <section v-if="showSubscriptions" class="sf-acct__section" :aria-labelledby="withOrders ? 'sf-acct-subs' : 'sf-acct-title'">
        <h2 v-if="withOrders" id="sf-acct-subs" class="sf-acct__section-title">Subscriptions</h2>
        <div v-if="!mine.length" class="sf-acct__empty">
          <p class="sf-acct__empty-title">You have no subscriptions with this email.</p>
          <p class="sf-muted">Subscribe to a product and it shows up here, with its next delivery and everything you can change.</p>
          <StorefrontAnchor :href="shopHref" class="sf-button">See what you can subscribe to</StorefrontAnchor>
        </div>

        <ul v-else class="sf-acct__list">
          <li v-for="contract in mine" :key="contract.id">
            <StorefrontSubscriptionCard
              :contract="contract"
              :asking="asking(contract)"
              @update:asking="(question) => setAsking(contract, question)"
              @done="done"
            />
          </li>
        </ul>
      </section>

      <!-- ── Orders ───────────────────────────────────────────── -->
      <section v-if="withOrders" class="sf-acct__section" aria-labelledby="sf-acct-orders">
        <h2 id="sf-acct-orders" class="sf-acct__section-title">Orders</h2>

        <div v-if="buyer?.isCompanyAdmin" class="d-flex flex-wrap ga-2" role="group" aria-label="Orders">
          <button type="button" class="sf-button" :class="{ 'sf-button--secondary': companyView }" :aria-pressed="!companyView"
            @click="router.replace({ query: {} })">My orders</button>
          <button type="button" class="sf-button" :class="{ 'sf-button--secondary': !companyView }" :aria-pressed="!!companyView"
            @click="router.replace({ query: { orders: 'company', po, shop } })">Company orders</button>
        </div>
        <div v-if="companyView" class="d-flex flex-wrap ga-4">
          <v-text-field v-model="po" label="Search by PO number" prepend-inner-icon="search" hide-details />
          <v-select v-model="shop" label="Location" :items="[{ title: 'All locations', value: '' }, ...locations.map(c => ({ title: c.name, value: c.id }))]" hide-details />
        </div>
        <p v-if="!orders.length && companyView" class="sf-acct__empty">No company orders match these filters.</p>
        <div v-else-if="!orders.length" class="sf-acct__empty">
          <!-- A subscriber has ordered here: "no orders" would not be true of them. -->
          <p class="sf-acct__empty-title">{{ mine.length ? 'No other orders yet' : 'No orders yet' }}</p>
          <p v-if="mine.length" class="sf-muted">Your {{ mine.length === 1 ? 'subscription is' : 'subscriptions are' }} above. When you order anything else with {{ email }}, it shows up here, with where it is.</p>
          <p v-else class="sf-muted">When you order with {{ email }}, your orders show up here, with where each one is.</p>
          <StorefrontAnchor href="/collections/all" class="sf-button">Start shopping</StorefrontAnchor>
        </div>

        <ul v-else class="sf-acct__list">
          <li v-for="order in orders" :key="order.id" class="sf-order">
            <div class="sf-order__head">
              <div class="sf-order__what">
                <h3 class="sf-order__number">Order {{ order.orderNumber }}</h3>
                <p v-if="companyView">Placed by {{ order.customer.name }} · {{ locations.find(c => c.id === order.companyId)?.name }}</p>
                <p v-if="order.poNumber">PO number {{ order.poNumber }}</p>
                <p v-if="invoiceText(order)">{{ invoiceText(order) }}</p>
                <p class="sf-muted">Placed {{ placed(order) }} · {{ itemsText(order) }}</p>
              </div>
              <StorefrontOrderStatus :status="shopperOrderStatus(order, tradeAccounts.invoiceFor(channelId, order.id))" />
            </div>

            <ul class="sf-order__lines">
              <li v-for="(line, i) in order.lineItems.slice(0, SHOWN_LINES)" :key="i" class="sf-order__line">
                <span class="sf-order__thumb" aria-hidden="true">
                  <img v-if="lineImage(productOfLine(line), line)" :src="lineImage(productOfLine(line), line)" alt="">
                  <v-icon v-else size="22">{{ iconOfLine(line) }}</v-icon>
                </span>
                <span class="sf-order__line-text">
                  <span class="sf-order__line-name">{{ line.product }}</span>
                  <span class="sf-muted">
                    <template v-if="detailOfLine(line)"><StorefrontLineText :text="detailOfLine(line)" :unbroken="storefront.sellsParts.value" /> · </template>
                    <template v-if="line.plan">{{ line.plan.name }} · </template>Qty {{ line.qty }}
                  </span>
                </span>
              </li>
            </ul>
            <p v-if="order.lineItems.length > SHOWN_LINES" class="sf-order__more sf-muted">
              and {{ order.lineItems.length - SHOWN_LINES }} more {{ order.lineItems.length - SHOWN_LINES === 1 ? 'item' : 'items' }}
            </p>

            <div class="sf-order__foot">
              <p class="sf-order__total">Total <strong>{{ formatMoney(orderSums(order).total) }}</strong></p>
              <StorefrontAnchor :href="orderHref(order)" class="sf-button sf-button--secondary sf-order__view">
                View order<span class="sf-acct__sr"> {{ order.orderNumber }}</span>
              </StorefrontAnchor>
            </div>
          </li>
        </ul>
      </section>
    </section>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. Every painted surface
   here sets its own text colour, so a dark theme cannot put dark text on it. */
.sf-acct {
  max-width: 860px;
  margin: 0 auto;
  padding: 40px 24px 0;
}

/* A theme on the sections drawing sets its headings' weight and case (a serif at its
   own weight); every other theme keeps the bold title it always had. */
.sf-page-title {
  font-weight: var(--sf-heading-weight, 700);
  text-transform: var(--sf-heading-case, none);
}

/* The heading takes focus only after signing in; no ring for that. */
.sf-page-title:focus {
  outline: none;
}

.sf-acct__link {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.sf-acct__link:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-acct__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 24px;
  margin-bottom: 24px;
}

.sf-acct__who {
  margin: 0;
  font-size: 14px;
}

/* Under the sign-in form, on its measure: the way in for a business. */
.sf-acct__trade-apply {
  max-width: 420px;
  margin: 24px auto 0;
  padding-top: 20px;
  border-top: 1px solid var(--sf-divider, #f0f0f0);
  font-size: 14px;
}

.sf-acct__trade-apply a {
  text-decoration: underline;
}

.sf-acct__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

/* Subscriptions, then orders: each under its own heading. */
.sf-acct__section + .sf-acct__section {
  margin-top: 48px;
}

.sf-acct__section-title {
  margin: 0 0 16px;
  font-family: var(--sf-heading-font, system-ui), -apple-system, 'Segoe UI', Roboto, sans-serif;
  font-size: 22px;
  font-weight: var(--sf-heading-weight, 700);
  line-height: 1.25;
  text-transform: var(--sf-heading-case, none);
}

.sf-acct__message {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 0 0 24px;
  padding: 14px 16px;
  border-radius: var(--sf-corner, 8px);
  background: #e3f2e6;
  color: #1b4d20;
  font-size: 15px;
}

.sf-acct__message:focus-visible {
  outline: 2px solid #1b4d20;
  outline-offset: 2px;
}

.sf-acct__empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding: 32px;
  border-radius: var(--sf-corner, 8px);
  background: var(--sf-surface, #f7f7f5);
  color: #121011;
}

.sf-acct__empty p {
  margin: 0;
}

.sf-acct__empty .sf-muted {
  color: #5f5f5f;
}

.sf-acct__empty-title {
  font-size: 18px;
  font-weight: 600;
}

.sf-acct__list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* ── An order ─────────────────────────────────────────────────── */
.sf-order {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 24px;
  border: 1px solid var(--sf-input-border, #c9c9c9);
  border-radius: var(--sf-radius, 8px);
}

.sf-order__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 16px;
}

.sf-order__what {
  min-width: 0;
}

.sf-order__what p {
  margin: 4px 0 0;
  font-size: 14px;
}

.sf-order__number {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.sf-order__lines {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sf-order__line {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 14px;
}

.sf-order__thumb {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  overflow: hidden;
  border-radius: min(var(--sf-radius, 6px), 6px);
  background: var(--sf-surface, #f7f7f5);
  color: #5f5f5f;
}

.sf-order__thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.sf-order__line-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.sf-order__line-name {
  font-weight: 600;
}

.sf-order__more {
  margin: -4px 0 0;
  font-size: 14px;
}

.sf-order__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 16px;
  padding-top: 16px;
  border-top: 1px solid var(--sf-divider, #f0f0f0);
}

.sf-order__total {
  margin: 0;
  font-size: 15px;
  font-variant-numeric: tabular-nums;
}

.sf-order__total strong {
  margin-left: 6px;
  font-weight: 700;
}

.sf-order__view {
  height: 44px;
  padding: 0 18px;
  font-size: 14px;
}

/* ── The sections drawing ─────────────────────────────────────────
   The store's narrow reading measure (shared with its policy pages) and gutter; order
   headings in the theme's heading type; the message in the theme's surface and text,
   its meaning in the icon's colour. A subscription card draws its own (StorefrontSubscriptionCard). */
.sf-acct.sf-acct--sections {
  max-width: var(--sf-measure-narrow, 860px);
  padding-inline: var(--sf-gutter, 24px);
}

.sf-acct--sections .sf-order__number {
  font-family: var(--sf-heading-font, system-ui), Georgia, serif;
  font-size: 24px;
  font-weight: var(--sf-heading-weight, 600);
  line-height: 1.2;
  text-transform: var(--sf-heading-case, none);
}

.sf-acct--sections .sf-acct__message {
  border: 1px solid var(--sf-divider, #e3e3e0);
  background: var(--sf-surface, #e3f2e6);
  color: var(--sf-text, #1b4d20);
}

.sf-acct--sections .sf-acct__message .v-icon {
  color: #2e6b34;
}

.sf-acct--sections .sf-acct__message:focus-visible {
  outline-color: var(--sf-text, #1b4d20);
}

@media (max-width: 640px) {
  .sf-acct {
    padding: 24px 16px 0;
  }

  .sf-order {
    padding: 16px;
  }

  .sf-order__head {
    flex-direction: column;
  }

  .sf-order__view {
    width: 100%;
  }
}
</style>
