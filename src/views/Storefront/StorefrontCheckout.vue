<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { businessName } from '@/b2b/applications'
import type { TradeBuyer } from '@/b2b/accounts'
import { minOrderAmount, minOrderShortfall, quickOrderRows } from '@/b2b/ordering'
import { fieldProblems, keptValues } from '@/b2b/ownFields'
import { depositOn } from '@/b2b/deposits'
import { invoiceDate } from '@/b2b/invoices'
import { quoteStanding } from '@/b2b/quotes'
import { localDateKey } from '@/maropay/model'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import { useTradeTeamStore } from '@/stores/useTradeTeam'
import StorefrontOwnFields from './StorefrontOwnFields.vue'
import { taxAdded, taxAmount, taxLabel } from '@/b2b/tax'
import { add, sum } from '@/maropay/money'
import type { CheckoutAddress, CheckoutCustomer, CheckoutLineItem } from '@/maropay/model'
import { isEmail } from '@/maropay/onboarding'
import { MAROPAY_STORE_ROUTE } from '@/maropay/readiness'
import { cardErrors, cardLabel, flowForMethod, payButtonText } from '@/maropay/storefront'
import type { CardInput, ShopperMethod } from '@/maropay/storefront'
import type { SavedAddress } from '@/storefront/addressBook'
import type { AddressBookOwner } from '@/storefront/sampleAddressBooks'
import { addressProblems, regionRequired } from '@/storefront/addressRules'
import { lineProduct, priceForQty, stockProblems } from '@/storefront/cart'
import { checkoutDraftSlot, offeredDraft } from '@/storefront/checkoutDraft'
import type { CheckoutDraft } from '@/storefront/checkoutDraft'
import { CHECKOUT_STEPS, deliveryMethods, deliveryNote, deliveryPriceText, nextStep, shownMethods, stepOfError, stepOfPart } from '@/storefront/checkoutSettings'
import type { CheckoutStep, DeliveryMethod, DeliveryMethodId, DeliveryOption } from '@/storefront/checkoutSettings'
import type { SnapshotCheckout } from '@/storefront/demoStores'
import { lineVehicle } from '@/storefront/fitment'
import { lineDetailText, lineImage, lineProductQuery, orderParam, withQuery } from '@/storefront/shopperOrders'
import { variantAvailable } from '@/storefront/variants'
import { useCommerceStore } from '@/stores/useCommerce'
import { useDemoStores } from '@/stores/useDemoStores'
import { useMaropayStore } from '@/stores/useMaropay'
import { lineTotal, useStorefrontCartStore, wholeQty } from '@/stores/useStorefrontCart'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import { useAddressBookStore } from '@/stores/useAddressBook'
import { useStoreContentStore } from '@/stores/useStoreContent'
import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { purchaseOptionsSettings } from '@/storefront/themeSections'
import { deliveryText } from '@/subscriptions/contracts'
import { minimumText, nextChargeDate, ordinal, recurringCharges, renewsAsLine, stepLabel } from '@/subscriptions/plans'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontCardFields from './StorefrontCardFields.vue'
import StorefrontCheckoutLogo from './StorefrontCheckoutLogo.vue'
import StorefrontCheckoutSheet from './StorefrontCheckoutSheet.vue'
import StorefrontDiscountCode from './StorefrontDiscountCode.vue'
import { useStorefrontDiscount } from './storefrontDiscount'
import StorefrontExpressButtons from './StorefrontExpressButtons.vue'
import StorefrontLineText from './StorefrontLineText.vue'
import StorefrontPayButton from './StorefrontPayButton.vue'
import StorefrontPaymentOptions from './StorefrontPaymentOptions.vue'
import StorefrontPricesHidden from './StorefrontPricesHidden.vue'
import StorefrontReceipt from './StorefrontReceipt.vue'
import StorefrontAddressBook from './StorefrontAddressBook.vue'
import { STOREFRONT } from './storefrontContext'
import { CATEGORY_ICONS, productHandle, storefrontProducts } from './storefrontCatalog'
import { useCheckoutSettings } from './storefrontCheckoutSettings'
import { priceListsOn } from './storefrontTrade'
import { linePriceList, planPriceOf, termsOf } from '@/b2b/pricing'
import { priceAt, startOf } from '@/b2b/quantity'

// The store's checkout (/checkout). One page in the real checkout's order —
// express buttons, then Contact, Delivery and Payment — beside the order summary.
// Payment follows the store's Maropay setup (Store › Payments): the methods in the
// merchant's order with the default chosen, cards offered as Maropay, the pay
// button's words, and express buttons when they're on. Each payment runs through
// Maropay like a real one and lands as an order in Commerce and a payment in
// Maropay Transactions. `?session=` keeps the outcome across a reload.
// An approved trade buyer (storefront.trade) checks out as themselves: their own
// email, the address from their application, an optional PO number, bank transfer
// where the store offers it, and nothing below the store's minimum order. The
// order carries the PO number and is tagged Wholesale.
// The store's sample account (its approved trade buyer where it takes business accounts,
// else its sample shopper) has saved addresses: signed in, it chooses where the order
// goes from them and keeps its own billing address (StorefrontAddressBook, MCB-12397).
// "Have an account? Sign in" signs it in, and `?account=sample` does too and puts a
// sample order in an empty cart, so a link opens a checkout ready to try.
// On a store that shows prices to approved trade buyers only, everyone else gets a short
// note in place of the checkout, asking them to sign in or apply (StorefrontPricesHidden),
// and an express link (`?express=`) starts nothing.
// The store's checkout builder (Store › Payments › Checkout builder) shapes the page:
// one page, or three steps (Customer details, Delivery, Payment) with a progress bar and
// Continue buttons; a confirm email field, the newsletter box, a company field and how
// saved addresses show; the delivery methods' order and free label (standard and Click &
// collect are free; express, on a store that charges for it, is added to the total); a signature box, a PO number and
// delivery instructions, which go on the order; which express and payment methods show
// and in what order; terms to agree to; the order summary's list and discount code; the
// logo and the checkout's own look (src/storefront/checkoutSettings.ts).
// Anyone else signed in on the account page checks out as themselves: their own email, and a
// name and address to type. What is typed and chosen here is kept for the tab, per store
// (src/storefront/checkoutDraft.ts; never the card), so a refresh keeps it, until the order
// is placed. An order for more than is in stock says so and cannot be paid.
// `?preview=builder` is the builder's own preview: the merchant's draft on a sample order,
// nobody really signed in (`&as=account` shows the store's sample account and its saved
// addresses), nothing charged, and the layer the merchant picks outlined on the page.

const route = useRoute()
const router = useRouter()
const storefront = inject(STOREFRONT)!
const maropay = useMaropayStore()
const commerce = useCommerceStore()
const cart = useStorefrontCartStore()
const shopper = useStorefrontShopperStore()

const channelId = computed(() => storefront.channel.value.id)
const accountId = computed(() => String(route.params.accountId ?? '2000290'))
const currency = computed(() => storefront.currency.value)
/** Every amount here is what is charged, to the last cent, written the store's way ("585,90 kr"). */
const formatMoney = storefront.formatExact
/**
 * Where the store delivers and who the form is filled in with. A demo store's own
 * checkout (src/storefront/demoStores) also says whether it offers Click & collect
 * and keeps the address typed here on the order.
 */
const profile: SnapshotCheckout = useDemoStores().snapshotOf(channelId.value)?.checkout ?? storefront.checkout.value
/** Click & collect is offered unless the store says it has no counter to collect from. */
const pickupOffered = profile.pickup !== false
const storeName = computed(() => storefront.chrome.value.wordmark)
// What the store's theme says about its subscriptions (the product page's purchase options
// block): its promise and its terms are one press away from the consent they belong to.
const subscriptionPolicy = computed(() => purchaseOptionsSettings(storefront.theme.value))

// ── The store's checkout builder ─────────────────────────────────────
const { preview, settings } = useCheckoutSettings(channelId)
const threeSteps = computed(() => settings.value.layout === 'three-step')
/** The builder previews the checkout as the store's sample account would see it. */
const previewAccount = computed(() => preview.value && query('as') === 'account')
/** The logo goes where the merchant put it: the header (StorefrontHeader), the order summary or the top of the form. */
function logoAt(place: 'summary' | 'form'): boolean {
  return settings.value.header.logo && settings.value.header.logoPosition === place
}

function query(key: string): string | null {
  const value = route.query[key]
  return typeof value === 'string' ? value : null
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

// ── What's being bought ─────────────────────────────────────────────
// Express "buy now" on a product page buys that item alone, in the variant chosen
// there (`?buy=<productId>&variant=<variantId>`); otherwise the cart.

const buyNow = computed(() => {
  // Through the store's own list, so an approved trade buyer buys at their trade price here too.
  const product = storefrontProducts(commerce.products, channelId.value).find((p) => p.id === Number(query('buy')))
  if (!product) return null
  // A variant counts only where the product has a choice to make, as in the cart.
  const variant = product.detail?.options.length ? product.detail.variantsList.find((v) => String(v.id) === query('variant')) : undefined
  return { product, variant, qty: wholeQty(query('qty')) }
})

/**
 * On the sections drawing the product page always names a variant in stock: a buy-now
 * link that names none, or one sold out, has nothing to buy (never an order for an
 * unknown size, and never the cart instead).
 */
const unbuyable = computed(() => {
  const now = buyNow.value
  return !!now && storefront.sectionsDrawing.value && !!now.product.detail?.options.length && (!now.variant || !variantAvailable(now.variant))
})

/** The vehicle a buy-now part names, as a cart line does: the shopper's, when the choice bought fits it. */
const buyNowVehicle = computed(() => (buyNow.value ? lineVehicle(buyNow.value.product, buyNow.value.variant, storefront.vehicle.value) : undefined))

/**
 * The builder's preview: one each of the store's first three products in stock. The cart is left
 * alone. A guest is shown the usual prices, whoever is signed in to the store in this browser.
 */
const previewLines = computed<CheckoutLineItem[]>(() => quickOrderRows(storefrontProducts(commerce.products, channelId.value))
  .filter((row) => row.inStock)
  // One choice of each product: a sofa in three colours looks like the same thing three times.
  .filter((row, i, rows) => rows.findIndex((other) => other.product.id === row.product.id) === i)
  .slice(0, 3)
  .map((row) => ({
    product: row.name, sku: row.sku, qty: 1, price: previewAccount.value ? row.price : row.retailPrice ?? row.price, productId: row.product.id,
    ...(row.variant ? { variantId: row.variant.id, variantTitle: row.variantTitle } : {}),
  })))

/** The price list a line is sold by, for its order to keep: only when the line's price is the list's, a plan's own discount after it. */
function soldBy({ productId, variantId, qty, price, plan }: Pick<CheckoutLineItem, 'productId' | 'variantId' | 'qty' | 'price' | 'plan'>): Pick<CheckoutLineItem, 'priceList'> {
  const product = commerce.products.find((p) => p.id === productId)
  const usual = product && ((variantId !== undefined && product.detail?.variantsList.find((v) => v.id === variantId)?.price) || product.price)
  const terms = usual ? termsOf(priceListsOn(channelId.value), usual, storefront.currency.value, product!.id, variantId) : null
  // A plan starts from the price for the smallest order, as its product page does.
  const now = terms && priceAt(terms, plan ? startOf(terms) : qty)
  return now && (plan ? planPriceOf(now.price, terms!.currency, plan) : now.price) === price ? { priceList: linePriceList(now, usual!) } : {}
}

/** A quote ordered at its price (`?quote=Q-1002`): only while it stands, and only for the company it was made for. */
const desk = useTradeDeskStore()
const quote = computed(() => {
  const now = storefront.trade.buyer.value
  const one = now && query('quote') ? desk.quotesOf(now).find(({ number }) => number === query('quote')) : undefined
  return one && (one.status === 'Ordered' || quoteStanding(one, localDateKey(Date.now())) === 'Sent') ? one : undefined
})

/** An order that was approved at the buyer's company, for them to pay (`?request=REQ-1001`). */
const team = useTradeTeamStore()
const request = computed(() => {
  const now = storefront.trade.buyer.value
  return now && query('request') ? team.requestsOf(now).find((one) => one.number === query('request') && one.status === 'Approved' && one.buyer.id === now.id) : undefined
})
/** Products and prices that are settled already: no cart, no code on top, no smallest order. */
const settled = computed(() => !!(query('quote') || query('request')))

const lineItems = computed<CheckoutLineItem[]>(() => (preview.value ? previewLines.value : settled.value ? ((quote.value ?? request.value)?.lines ?? []).map((line) => ({
      product: line.name, sku: line.sku, qty: line.qty, price: line.offer ?? line.price, productId: line.productId,
      ...(line.variantId !== undefined ? { variantId: line.variantId, variantTitle: line.option ?? '' } : {}),
    })) : unbuyable.value ? [] : buyNow.value
  ? [{
      product: buyNow.value.product.name,
      sku: buyNow.value.variant?.sku || buyNow.value.product.sku,
      qty: buyNow.value.qty,
      price: priceForQty(buyNow.value.variant ?? buyNow.value.product, buyNow.value.qty),
      productId: buyNow.value.product.id,
      ...(buyNow.value.variant ? { variantId: buyNow.value.variant.id, variantTitle: buyNow.value.variant.title } : {}),
      ...(buyNowVehicle.value ? { vehicle: buyNowVehicle.value } : {}),
      ...soldBy({ productId: buyNow.value.product.id, variantId: buyNow.value.variant?.id, qty: buyNow.value.qty, price: priceForQty(buyNow.value.variant ?? buyNow.value.product, buyNow.value.qty) }),
    }]
  : cart.linesFor(channelId.value).map((l) => ({
      product: l.name,
      sku: l.sku,
      qty: l.qty,
      price: l.price,
      productId: l.productId,
      ...(l.variantId !== undefined ? { variantId: l.variantId } : {}),
      ...(l.variantTitle ? { variantTitle: l.variantTitle } : {}),
      ...(l.vehicle ? { vehicle: l.vehicle } : {}),
      ...(l.plan ? { plan: l.plan } : {}),
      ...soldBy(l),
    }))))

// ── The payment under way (persisted, so a reload resumes it) ──────

const session = computed(() => {
  const id = query('session')
  return id ? maropay.state.sessions.find((s) => s.id === id && s.channelId === channelId.value) ?? null : null
})
const payment = computed(() => (session.value?.paymentId ? maropay.paymentById(session.value.paymentId) ?? null : null))
const done = computed(() => session.value?.state === 'complete' || session.value?.state === 'processing')

/** After the order is placed the summary shows what was bought, not the (now empty) cart. */
const shownLines = computed(() => (done.value && session.value ? session.value.lineItems : lineItems.value))
const subtotal = computed(() => sum(shownLines.value.map((l) => lineTotal(l, currency.value)), currency.value))

// ── Discount code ────────────────────────────────────────────────────
// A campaign's code lowers this order: the total, the pay button and what is
// charged. Each covered line carries the code, so the order in the admin shows it.
// A quote's price is the price: no code goes on top of it.
const code = useStorefrontDiscount(() => (settled.value ? [] : lineItems.value), () => subtotal.value)
/** What the goods come to after the code: what a trade minimum is measured against. */
const goods = computed(() => code.payable.value)
/** The store's tax on the goods, or that this company buys without it. An order that is placed keeps its own. */
const tax = computed(() => (done.value && session.value ? session.value.tax : storefront.trade.taxOn(goods.value)))
/** ", ex GST" after the subtotal while the lines are without it. */
const exTax = computed(() => (storefront.trade.exTax.value ? `, ${storefront.trade.exTax.value}` : ''))
/** What is charged: the goods, their tax and the delivery chosen. */
const total = computed(() => add(add(goods.value, taxAdded(tax.value, currency.value)), shippingCost.value))
/** The lines as they are paid for: covered ones say which code took what off. */
const paidLines = computed<CheckoutLineItem[]>(() => {
  const discount = code.discount.value
  if (!discount) return lineItems.value
  return lineItems.value.map((line, index) => (discount.covers[index] ? { ...line, coupon: discount.code, discountPct: discount.discountPct } : line))
})
const itemCount = computed(() => shownLines.value.reduce((n, l) => n + l.qty, 0))
const offer = computed(() => storefront.offerFor(total.value))

// ── Subscriptions ────────────────────────────────────────────────────
// A line bought on a plan is charged again each interval, so the shopper has to
// agree to that here. Express buttons skip this form, so they are not offered.
// A line that renews as another product is charged that product's price (its
// renewal step), and a plan with a minimum number of orders is named in the consent.

/** What is charged again, and how often. */
const recurring = computed(() => recurringCharges(shownLines.value, (line) => lineTotal(line, currency.value)))
const recurringText = computed(() => recurring.value.map((c) => `${formatMoney(c.amount)} ${c.interval}`).join(' and '))
/** The plans bought here that hold the shopper to a number of orders before they can cancel, once each: the consent names them. */
const commitments = computed(() => [...new Map(shownLines.value
  .flatMap((l) => (l.plan && minimumText(l.plan) ? [[l.plan.id, l.plan] as const] : []))).values()])
/** The lines that renew as another product (a starter kit, then refills), for the confirmation. */
const renewing = computed(() => shownLines.value.filter((l) => l.plan?.renewsAs))
/** What such a line is charged at each later delivery: its renewal step, times its quantity. */
function renewalCharge(line: CheckoutLineItem) {
  return recurringCharges([line], (l) => lineTotal(l, currency.value))[0]!.amount
}
const consent = ref(false)
/** Why the order can't be placed for what is in stock now, a line for each item: "Unwind: Only 5 in stock. You asked for 8." */
const outOfStock = computed(() => stockProblems(lineItems.value, storefrontProducts(commerce.products, channelId.value)).flatMap((why, i) => {
  const line = lineItems.value[i]!
  return why ? [`${[line.product, variantText(line)].filter(Boolean).join(', ')}: ${why}`] : []
}))
/** The express buttons the merchant shows (offerFor); none on a subscription, a trade order short of its minimum, or one the stock can't fill. */
const expressMethods = computed(() => (recurring.value.length || shortfall.value || outOfStock.value.length ? [] : offer.value.express))
/** The next charge of the soonest plan, for the confirmation. */
const nextCharge = computed(() => {
  const s = session.value
  if (!s?.order) return null
  const dates = s.lineItems.flatMap((l) => (l.plan ? [nextChargeDate(s.order!.date, l.plan)] : [])).sort()
  // The way the store writes dates: "December 24, 2026", or "24 December 2026" for a store that writes amounts its own way.
  return dates[0] ? new Date(`${dates[0]}T00:00:00`).toLocaleDateString(storefront.ownMoneyFormat.value ? 'en-GB' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' }) : null
})

function iconFor(line: CheckoutLineItem): string {
  const category = lineProduct(commerce.products, line)?.category
  return (category && CATEGORY_ICONS[category]) || 'package'
}

/** The line's picture: the chosen colour's own photo, else the product's first. */
function imageFor(line: CheckoutLineItem): string | undefined {
  return lineImage(lineProduct(commerce.products, line), line)
}

/** "Size M · Sand", or "Front · Part # TQ-BRK-4471 · Fits 2019 Ford F-150" on a store that sells parts, under the line's name. */
function variantText(line: CheckoutLineItem): string {
  return lineDetailText(lineProduct(commerce.products, line), line, { partNumber: storefront.sellsParts.value })
}

/** Back to what is being bought: the product page on the variant chosen, or the cart. */
const editHref = computed(() => {
  const now = buyNow.value
  if (!now) return '/cart-page'
  if (unbuyable.value) return `/products/${productHandle(now.product)}`
  const line = lineItems.value[0]!
  return withQuery(`/products/${productHandle(now.product)}`, lineProductQuery(now.product, line))
})

// ── Form ─────────────────────────────────────────────────────────────
// A sample shopper is filled in so a test payment is one press away. Who that is and
// where the store delivers follow the store (src/storefront/checkoutProfile.ts).

const { email: sampleEmail, ...sampleAddress } = profile.shopper
const contact = reactive({ email: sampleEmail, confirm: sampleEmail, news: false })
// The newsletter box starts as the merchant chose; the shopper's own tick decides after that.
watch(() => settings.value.customer.newsletter.preselect, (on) => { contact.news = on }, { immediate: true })
const newsletterLabel = computed(() => settings.value.customer.newsletter.label.trim() || 'Email me news and offers')
const address = reactive({ ...sampleAddress, company: '' })

// ── Delivery ─────────────────────────────────────────────────────────
// The store's delivery methods in the merchant's order. Standard delivery is chosen to start
// with, wherever it is listed: the cheapest, so nobody pays for speed they didn't pick.
const DELIVERY_ICONS: Record<DeliveryMethodId, string> = { standard: 'truck', express: 'zap', pickup: 'store' }
/** Paid express delivery, unless the store's pages promise free delivery on every order (the demo stores). */
const expressOffered = profile.expressDelivery !== false
const deliveryChoices = computed(() => deliveryMethods(currency.value, { express: expressOffered, pickup: pickupOffered, standardTime: profile.standardTime }, settings.value.delivery.sort))
const deliveryId = ref<DeliveryMethodId>('standard')
const chosenDelivery = computed(() => deliveryChoices.value.find((m) => m.id === deliveryId.value) ?? deliveryChoices.value[0]!)
const delivery = computed<'ship' | 'pickup'>(() => (deliveryId.value === 'pickup' ? 'pickup' : 'ship'))
const shippingCost = computed(() => chosenDelivery.value.price)
function priceText(method: DeliveryMethod): string {
  return deliveryPriceText(method.price, settings.value.delivery.freeLabel, formatMoney)
}
/** A signature on delivery: ticked to start with when the merchant asks for one by default. */
const signature = ref(false)
watch(() => settings.value.options.signature.required, (on) => { signature.value = on }, { immediate: true })
const deliveryInstructions = ref('')
/** The delivery options the merchant shows, in their order. A signature and instructions are for a delivery, not a collection. */
const optionsShown = computed<DeliveryOption[]>(() => settings.value.options.order.filter((id) => {
  if (id === 'purchase-order') return poShown.value
  if (id === 'signature') return settings.value.options.signature.visible && delivery.value === 'ship'
  return settings.value.options.instructions.visible && delivery.value === 'ship'
}))

// ── Trade ────────────────────────────────────────────────────────────
// An approved trade buyer never checks out as the sample shopper: the order is
// theirs, so the email is the one they are signed in with (it cannot be changed
// here) and the address comes from their application: where they asked for
// deliveries, else the business address.

// The store's sample account: its approved trade buyer where it takes business accounts, else its sample shopper.
const addressBooks = useAddressBookStore()
const tradeAccounts = useTradeAccountsStore()
const sampleTradeApp = computed(() => tradeAccounts.sampleBuyerFor(channelId.value))
/** Who "Sign in" signs in: the store's approved trade buyer, else its sample shopper. */
const sampleAccount = computed(() => {
  const app = sampleTradeApp.value
  return app
    ? { email: app.applicant.email, label: businessName(app) }
    : { email: profile.shopper.email, label: `${profile.shopper.firstName} ${profile.shopper.lastName}` }
})

/** The approved trade buyer checking out; in the builder's preview, the sample account when it is one. */
const buyer = computed<TradeBuyer | undefined>(() => (preview.value
  ? (previewAccount.value && sampleTradeApp.value ? tradeAccounts.buyerFor(channelId.value, sampleTradeApp.value.applicant.email) : undefined)
  : storefront.trade.buyer.value))
const poNumber = ref('')
/** What the store asks for on a business order beside the PO number (src/b2b/ownFields.ts). */
const ownFields = computed(() => (buyer.value ? desk.fieldsFor(channelId.value, 'order', true) : []))
const own = ref<Record<string, string>>({})
const ownProblems = computed(() => fieldProblems(ownFields.value, own.value))
/** The PO number field: always for an approved trade buyer, and for everyone where the merchant asks for one. */
const poShown = computed(() => !!buyer.value || settings.value.options.purchaseOrder.visible)
function fillFromBuyer(app: TradeBuyer | undefined): void {
  if (!app) return
  const to = app.application?.shippingAddress ?? app.application?.address ?? app.company.address
  contact.email = app.applicant.email
  contact.confirm = app.applicant.email
  Object.assign(address, {
    firstName: app.applicant.firstName, lastName: app.applicant.lastName,
    address1: to.line1, city: to.city, region: to.region, postcode: to.postalCode, country: to.country,
  })
}
// By the application's id: a change another tab saves must not write over an address the buyer is typing.
watch(() => buyer.value?.id, () => fillFromBuyer(buyer.value), { immediate: true })

// The store's sample account, signed in, picks the delivery address from its saved ones
// and has a billing address of its own; everyone else types the address as before.
const signedInEmail = computed(() => (preview.value
  ? (previewAccount.value ? sampleAccount.value.email.toLowerCase() : null)
  : shopper.emailFor(channelId.value)?.toLowerCase() ?? null))
/** Whose saved addresses the checkout shows: an approved trade buyer, or the store's sample shopper; else nobody's. */
const bookOwner = computed<AddressBookOwner | null>(() => {
  const app = buyer.value
  if (app) {
    return {
      email: app.applicant.email, kind: 'trade', name: app.name, company: app.company.name,
      home: app.application?.shippingAddress ?? app.application?.address ?? app.company.address, ...(app.application?.billingAddress ? { billing: app.application.billingAddress } : {}),
    }
  }
  if (signedInEmail.value !== profile.shopper.email.toLowerCase()) return null
  const s = profile.shopper
  return {
    email: s.email, kind: 'shopper', name: `${s.firstName} ${s.lastName}`,
    home: { line1: s.address1, city: s.city, region: s.region, postalCode: s.postcode, country: s.country },
  }
})
const usesBook = computed(() => !!bookOwner.value)
// The sample shopper, signed in, checks out as themselves, whoever the form held before.
watch(() => (bookOwner.value?.kind === 'shopper' ? bookOwner.value.email : null), (email) => {
  if (!email) return
  contact.email = email
  contact.confirm = email
  Object.assign(address, { firstName: profile.shopper.firstName, lastName: profile.shopper.lastName })
}, { immediate: true })
// Anyone else signed in checks out as themselves too: their email, and nobody else's name or address.
watch(() => (bookOwner.value || done.value ? null : signedInEmail.value), (email) => {
  if (!email) return
  contact.email = email
  contact.confirm = email
  Object.assign(address, { firstName: '', lastName: '', address1: '', city: '', region: '', postcode: '' })
}, { immediate: true })
function signInSample(): void {
  // The builder's preview signs nobody in: it shows the sample account, and the builder's own switch follows.
  if (preview.value) {
    void router.replace({ query: { ...route.query, as: 'account' } })
    window.parent.postMessage({ type: 'checkout-builder:as', as: 'account' }, window.location.origin)
    return
  }
  shopper.signIn(channelId.value, sampleAccount.value.email)
}
/** An empty cart gets a sample order: one of the first part, or for a trade buyer enough to pass the store's minimum. */
function fillSampleCart(): void {
  if (buyNow.value || cart.linesFor(channelId.value).length) return
  const trade = !!buyer.value
  const minimum = trade ? storefront.trade.settings.value.minOrder : 0
  let sum = 0
  for (const row of quickOrderRows(storefrontProducts(commerce.products, channelId.value)).filter((r) => r.inStock)) {
    if (sum > 0 && sum >= minimum * 1.2) break
    const qty = trade ? 4 : 1
    const added = cart.add(channelId.value, row.product, qty, row.variant ? { variant: row.variant } : undefined)
    sum += Number(row.price) * added.qty
  }
}
const shipToSaved = ref<SavedAddress | null>(null)
const billToSaved = ref<SavedAddress | null>(null)
/** A new or edited address is open and not used yet. */
const addressOpen = ref(false)

// ── Kept for a refresh ───────────────────────────────────────────────
// For the tab, per store, and only for whoever was signed in when it was typed. The builder's preview keeps nothing.
const kept = checkoutDraftSlot(channelId.value, tabStorage())
function tabStorage(): Storage | undefined {
  try {
    return sessionStorage
  } catch {
    return undefined
  }
}
const typed = (): CheckoutDraft => ({
  who: signedInEmail.value ?? '',
  contact: { ...contact },
  address: { ...address },
  delivery: deliveryId.value,
  signature: signature.value,
  instructions: deliveryInstructions.value,
  poNumber: poNumber.value,
  shipTo: shipToSaved.value,
  billTo: billToSaved.value,
})
const lastDraft = preview.value ? null : kept.load()
const draft = lastDraft && offeredDraft(lastDraft, { countries: profile.countries, country: address.country, methods: deliveryChoices.value.map((m) => m.id) })
if (draft && draft.who === (signedInEmail.value ?? '')) {
  Object.assign(contact, draft.contact)
  Object.assign(address, draft.address)
  deliveryId.value = draft.delivery
  signature.value = draft.signature
  deliveryInstructions.value = draft.instructions
  poNumber.value = draft.poNumber
}
/** The saved addresses chosen before, for the address book to start on: the account's that chose them, and no other's. */
const keptAddresses = computed(() => (draft && draft.who === bookOwner.value?.email.toLowerCase() ? draft : null))
watch(typed, (now) => {
  if (!preview.value && !done.value) kept.save(now)
}, { deep: true })

const fromBook = (a: SavedAddress): CheckoutAddress => ({
  name: a.company ? `${a.name}, ${a.company}` : a.name,
  line1: a.line1, city: a.city, region: a.region, postalCode: a.postalCode, country: a.country,
})
/** The countries the store delivers to, and the buyer's own when their application names another. */
const countries = computed(() => (profile.countries.includes(address.country) ? profile.countries : [...profile.countries, address.country]))
/** How much more a trade order needs before it reaches the store's minimum; null when it is there, or for any other shopper. */
const shortfall = computed(() => (buyer.value && !settled.value && lineItems.value.length ? minOrderShortfall(goods.value, storefront.trade.settings.value.minOrder) : null))
const shortText = computed(() => (shortfall.value
  ? `Trade orders start at ${formatMoney(minOrderAmount(storefront.trade.settings.value.minOrder, currency.value)!)}. Add ${formatMoney(shortfall.value)} more to check out.`
  : ''))
const card = ref<CardInput>({ number: '4242 4242 4242 4242', expiry: '12 / 30', cvc: '123' })

/**
 * Every provider's methods — Maropay's beside the merchant's own and the manual ones — in the
 * store's lineup order, or the order the checkout builder sets, without the ones it switches off.
 */
const shownToPay = computed<ShopperMethod[]>(() => shownMethods(offer.value.methods, settings.value.payment))
/** More than this buyer may order by themselves, and nobody at their company approved it (src/b2b/buyerRules.ts). */
const askWhy = computed(() => (buyer.value && !request.value && !done.value ? storefront.trade.asks(total.value, formatMoney) : ''))
/** What a business pays now, by card, when the store asks for a part up front; the rest goes on its invoice (src/b2b/deposits.ts). */
const deposit = computed(() => {
  if (!buyer.value || preview.value || !shownToPay.value.some(({ category }) => category === 'cards')) return null
  const collections = lineItems.value.flatMap((line) => commerce.products.find(({ id }) => id === line.productId)?.collections ?? [])
  return depositOn(team.depositOf(channelId.value), total.value, collections, tradeAccounts.creditFor(buyer.value.company), localDateKey(Date.now()), quote.value?.deposit)
})
const options = computed<ShopperMethod[]>(() => (deposit.value ? shownToPay.value.filter(({ category }) => category === 'cards') : shownToPay.value))
/** The store takes payments, but the checkout builder switches every way to pay off. */
const allSwitchedOff = computed(() => !options.value.length && offer.value.methods.length > 0)

const methodId = ref<string | null>(null)
watch(() => options.value.map((m) => m.id + m.disabled).join(), () => {
  const eligible = options.value.filter(m => !m.disabled)
  // The builder's preview always shows what a shopper finds chosen on arrival.
  if (preview.value || !eligible.some(m => m.id === methodId.value)) methodId.value = eligible.find(m => m.id === offer.value.defaultMethodId)?.id ?? eligible[0]?.id ?? null
}, { immediate: true })
const method = computed<ShopperMethod | null>(() => options.value.find((m) => m.id === methodId.value) ?? null)
const isCard = computed(() => method.value?.category === 'cards')

const attempted = ref(false)
const errors = computed<Record<string, string>>(() => {
  const e: Record<string, string> = {}
  if (!isEmail(contact.email)) e.email = 'Enter an email address like name@example.com.'
  else if (settings.value.customer.confirmEmail && !buyer.value && contact.confirm.trim().toLowerCase() !== contact.email.trim().toLowerCase()) {
    e.confirmEmail = 'Enter the same email address again.'
  }
  // An account with saved addresses has its own name, which may be one word: no field asks for it here.
  if (!usesBook.value) {
    if (!address.firstName.trim()) e.firstName = 'Enter a first name.'
    if (!address.lastName.trim()) e.lastName = 'Enter a last name.'
    if (settings.value.customer.company.visible && settings.value.customer.company.required && !address.company.trim()) e.company = 'Enter a company name.'
  }
  if (usesBook.value) {
    if (delivery.value === 'ship' && addressOpen.value) e.shipTo = 'Use the new address, or cancel it.'
    else if (delivery.value === 'ship' && !shipToSaved.value) e.shipTo = 'Choose where to send this order.'
  } else if (delivery.value === 'ship') {
    const { line1, postalCode, ...place } = addressProblems({ ...address, line1: address.address1, postalCode: address.postcode })
    Object.assign(e, place, line1 && { address1: line1 }, postalCode && { postcode: postalCode })
  }
  if (isCard.value) {
    for (const [key, message] of Object.entries(cardErrors(card.value, Date.now()))) e[`card.${key}`] = message
  }
  if (optionsShown.value.includes('instructions') && settings.value.options.instructions.required && !deliveryInstructions.value.trim()) {
    e.instructions = 'Tell us how to deliver your order.'
  }
  if (settings.value.payment.terms === 'required' && !termsAgreed.value) e.terms = 'Tick the box to agree to the terms and conditions.'
  for (const [id, why] of Object.entries(ownProblems.value)) e[`own.${id}`] = why
  if (recurring.value.length && !consent.value) e.consent = 'Tick the box to agree to the repeat charges.'
  return e
})
/** Shown after a press of Pay, or of the Continue that leaves the field's step. */
function errorFor(key: string): string | null {
  return attempted.value || triedSteps.value.includes(stepOfError(key)) ? errors.value[key] ?? null : null
}

// ── Terms ────────────────────────────────────────────────────────────
// Where the merchant asks for them, the shopper agrees to the store's terms before paying:
// its own terms page or policy, opened in a new tab so what is typed here stays.
const termsAgreed = ref(false)
const storeContent = useStoreContentStore()
const termsHref = computed(() => {
  const entry = (['policy', 'page'] as const)
    .flatMap((kind) => storeContent.entriesForChannel(channelId.value, kind))
    .find((e) => e.status === 'Active' && e.handle && /terms/i.test(e.title))
  if (!entry) return null
  return router.resolve(storefront.link(`/${entry.kind === 'policy' ? 'policies' : 'page'}/${entry.handle}`)).href
})

// ── Three steps ──────────────────────────────────────────────────────
// Customer details, then Delivery, then Payment: Continue checks the step's own fields first.
// A step done can be opened again from the progress bar or the summary of what was given.
const step = ref<CheckoutStep>('customer')
const stepIndex = computed(() => CHECKOUT_STEPS.findIndex((s) => s.id === step.value))
/** The steps whose Continue was pressed: their fields' errors show. */
const triedSteps = ref<CheckoutStep[]>([])
const STEP_HEADINGS: Record<CheckoutStep, string> = { customer: 'sf-co-contact', delivery: 'sf-co-delivery', payment: 'sf-co-payment' }
/** The part shows now: on one page every part; in three steps, the open step's. */
function onStep(id: CheckoutStep): boolean {
  return !threeSteps.value || step.value === id
}
async function goTo(id: CheckoutStep): Promise<void> {
  step.value = id
  await nextTick()
  const heading = document.getElementById(STEP_HEADINGS[id])
  // On a phone the order summary is above the form, so the page's top would show that and not the step.
  if (window.matchMedia('(max-width: 900px)').matches) (document.querySelector('.sf-co__progress') ?? heading)?.scrollIntoView()
  else window.scrollTo({ top: 0 })
  heading?.focus({ preventScroll: true })
}
async function advance(): Promise<void> {
  const now = step.value
  if (!triedSteps.value.includes(now)) triedSteps.value = [...triedSteps.value, now]
  if (Object.keys(errors.value).some((key) => stepOfError(key) === now)) return void focusFirstError()
  const next = nextStep(now)
  if (next) await goTo(next)
}

/** A US address has a ZIP code. Said so on the sections drawing; every other theme keeps "Postcode". */
const postcodeLabel = computed(() => (storefront.sectionsDrawing.value && address.country === 'United States' ? 'ZIP code' : 'Postcode'))

const shipTo = computed(() => (delivery.value === 'pickup'
  ? 'Collect in store'
  : usesBook.value ? (shipToSaved.value ? `${shipToSaved.value.line1}, ${shipToSaved.value.city}` : '') : `${address.address1}, ${address.city}`))
/**
 * The address typed goes with the order; "Collect in store" stands in for the street on a
 * pickup. A buyer with an address book sends the address chosen from it, with who
 * receives it, and their own billing address.
 */
const customer = computed<CheckoutCustomer>(() => ({
  name: bookOwner.value?.name ?? `${address.firstName} ${address.lastName}`.trim(),
  email: contact.email.trim(),
  ...(contact.news ? { newsletter: true as const } : {}),
  ...(usesBook.value
    ? {
        ...(delivery.value === 'pickup'
          ? { address: { line1: 'Collect in store', city: '', region: '', postalCode: '', country: billToSaved.value?.country ?? address.country } }
          : shipToSaved.value ? { address: fromBook(shipToSaved.value) } : {}),
        ...(billToSaved.value ? { billingAddress: fromBook(billToSaved.value) } : {}),
      }
    : {
        address: delivery.value === 'pickup'
          ? { line1: 'Collect in store', city: '', region: '', postalCode: '', country: address.country }
          : {
              line1: address.address1.trim(), city: address.city.trim(), region: address.region.trim(), postalCode: address.postcode.trim(), country: address.country,
              // The company typed, where the store asks for one, goes with who receives it, as a saved address's does.
              ...(settings.value.customer.company.visible && address.company.trim()
                ? { name: `${address.firstName} ${address.lastName}`.trim() + `, ${address.company.trim()}` }
                : {}),
            },
      }),
}))

// ── Paying ───────────────────────────────────────────────────────────

const busy = ref(false)
const problem = ref<string | null>(null)
/** The builder's preview was asked to pay. */
const previewNote = ref(false)
async function showPreviewNote(): Promise<void> {
  previewNote.value = true
  await nextTick()
  const note = document.getElementById('sf-co-preview-note')
  note?.scrollIntoView({ block: 'center' })
  note?.focus({ preventScroll: true })
}
/** Apple Pay / Google Pay sheet, before the payment starts. */
const walletId = ref<string | null>(null)

const payButton = ref<InstanceType<typeof StorefrontPayButton> | null>(null)
const receipt = ref<InstanceType<typeof StorefrontReceipt> | null>(null)

const failure = computed(() => {
  if (session.value?.state !== 'failed') return null
  const label = labelFor(session.value.methodId)
  switch (payment.value?.failure?.code) {
    case 'card_declined': return 'Your card was declined, so nothing was taken. Try another card or another way to pay.'
    case 'authentication_abandoned': return 'You didn’t finish confirming with your bank, so nothing was taken. Try again when you’re ready.'
    case 'redirect_abandoned': return `You didn’t finish on ${label}, so nothing was taken. Try again or choose another way to pay.`
    default: return payment.value?.failure?.message ?? 'The payment didn’t go through, so nothing was taken.'
  }
})
const message = computed(() => problem.value ?? failure.value)

function labelFor(id: string): string {
  return offer.value.methods.find((m) => m.id === id)?.label ?? maropay.methods.find((m) => m.id === id)?.label ?? 'the payment page'
}

const sheet = computed(() => {
  if (session.value?.state === 'requires_action') return 'authenticate' as const
  if (session.value?.state === 'redirected') return 'redirect' as const
  return walletId.value ? ('wallet' as const) : null
})
const sheetMethod = computed(() => {
  const id = sheet.value === 'wallet' ? walletId.value! : session.value?.methodId ?? ''
  return { id, label: labelFor(id) }
})
const sheetInstalment = computed(() => (sheetMethod.value.id === 'affirm' ? offer.value.monthly.amount : offer.value.payIn4.amount))

/** The first field to fix that is on the page now (in three steps the others are in a closed step). */
async function focusFirstError(): Promise<void> {
  await nextTick()
  const fields = [...document.querySelectorAll<HTMLElement>('.sf-co [aria-invalid="true"], .sf-co #sf-ab-err')]
  fields.find((el) => el.offsetParent !== null)?.focus()
}

async function submit(): Promise<void> {
  if (busy.value) return
  // In three steps, Enter in a field before the last step is its Continue.
  if (threeSteps.value && step.value !== 'payment') return void advance()
  attempted.value = true
  problem.value = null
  previewNote.value = false
  // Below the store's minimum a trade order cannot be placed; the note above the button says how much is missing.
  if (shortfall.value) return void document.getElementById('sf-co-min')?.focus()
  if (askWhy.value) return void document.getElementById('sf-co-ask')?.focus()
  // Nor can more than is in stock; the note says which items.
  if (outOfStock.value.length) return void document.getElementById('sf-co-stock')?.focus()
  // The earliest step's first: what the shopper would meet first going through the steps.
  const rank = (key: string) => CHECKOUT_STEPS.findIndex((s) => s.id === stepOfError(key))
  const firstError = Object.keys(errors.value).sort((a, b) => rank(a) - rank(b))[0]
  if (firstError) {
    // A field of an earlier step that needs fixing opens that step.
    if (threeSteps.value && stepOfError(firstError) !== step.value) step.value = stepOfError(firstError)
    return void focusFirstError()
  }
  const chosen = method.value
  if (!chosen) return
  // The builder's preview charges nothing: it says so.
  if (preview.value) return void showPreviewNote()
  viaExpress.value = false
  if (chosen.category === 'wallets' && !chosen.redirects) walletId.value = chosen.id
  else await pay(chosen)
}

/** The payment under way came from an express button, which skips the form. */
const viaExpress = ref(false)

/**
 * Express buttons skip the form, but the order still needs to know who it is for and
 * where it goes: someone signed in who has typed neither is asked first.
 */
async function express(id: string): Promise<void> {
  if (busy.value) return
  if (preview.value) return void showPreviewNote()
  const chosen = expressMethods.value.find((m) => m.id === id)
  if (!chosen) return
  problem.value = null
  if (Object.keys(errors.value).some((key) => stepOfError(key) === 'customer')) {
    step.value = 'customer'
    if (!triedSteps.value.includes('customer')) triedSteps.value = [...triedSteps.value, 'customer']
    return void focusFirstError()
  }
  viaExpress.value = true
  if (chosen.redirects) await pay(chosen)
  else walletId.value = chosen.id
}

async function pay(chosen: ShopperMethod): Promise<void> {
  if (shortfall.value || askWhy.value || outOfStock.value.length) return
  busy.value = true
  await delay(700)
  // An express button has a list of its own: it can show while its method is hidden from the payment list.
  const offered = viaExpress.value ? expressMethods.value : options.value
  if (chosen.disabled || !offered.some(m => m.id === chosen.id && !m.disabled && m.label === chosen.label)) {
    busy.value = false
    problem.value = 'Review your payment options and try again.'
    return refocusPay()
  }
  const input = {
    channelId: channelId.value,
    methodId: chosen.id,
    flow: flowForMethod(chosen, card.value.number),
    amount: total.value,
    customer: customer.value,
    lineItems: paidLines.value,
    cardLabel: chosen.category === 'cards' ? cardLabel(card.value.number) : null,
    // The same flag the offer was made with, so the page and the adapter agree on bank transfer.
    tradeBankTransfer: storefront.trade.bankTransfer.value,
    ...(buyer.value ? { trade: true as const, companyId: buyer.value.companyId } : {}),
    ...(poShown.value && poNumber.value.trim() ? { poNumber: poNumber.value } : {}),
    ...(tax.value ? { tax: tax.value } : {}),
    own: [...(quote.value ? [{ label: 'Quote', value: quote.value.number, buyer: true }] : []), ...keptValues(ownFields.value, own.value)],
    shipping: shippingCost.value,
    shippingMethod: chosenDelivery.value.name,
    ...(delivery.value === 'ship' ? { deliveryNote: deliveryNote(settings.value, signature.value, deliveryInstructions.value, viaExpress.value) } : {}),
  }
  if (deposit.value) {
    const { now, terms } = deposit.value
    if (input.flow === 'declined') {
      busy.value = false
      problem.value = 'The bank declined this card. Nothing was paid. Try another one.'
      return refocusPay()
    }
    // The whole order goes on an invoice, and the deposit is the first payment on it.
    const result = await maropay.placeOnAccount({ ...input, methodId: 'on_account', flow: 'manual', cardLabel: null, deposit: { now, terms } })
    if (result.ok && result.value.session.invoice) await maropay.recordInvoicePayment(result.value.session.invoice, { date: localDateKey(Date.now()), method: 'Card' }, { amount: now, by: customer.value.name, reference: `Deposit, card ending ${card.value.number.replace(/\D/g, '').slice(-4)}` })
    if (result.ok) await router.replace({ query: { ...route.query, session: result.value.session.id } })
    else problem.value = result.error.message
    busy.value = false
    return refocusPay()
  }
  if (chosen.id === 'on_account') {
    const result = await maropay.placeOnAccount(input)
    if (result.ok) await router.replace({ query: { ...route.query, session: result.value.session.id } })
    else problem.value = result.error.message
    busy.value = false
    return refocusPay()
  }
  const started = maropay.startCheckout(input)
  if (!started.ok) {
    busy.value = false
    problem.value = started.error.message
    return refocusPay()
  }
  const { express: _express, ...rest } = route.query
  await router.replace({ query: { ...rest, session: started.value.id } })
  const step = maropay.confirmCheckout(started.value.id)
  busy.value = false
  if (!step.ok) problem.value = step.error.message
  await refocusPay()
}

/** Pay was disabled while busy, which drops focus; give it back when the shopper stays on the form. */
async function refocusPay(): Promise<void> {
  await nextTick()
  if (!done.value && !sheet.value) payButton.value?.focus()
}

async function confirmSheet(): Promise<void> {
  if (sheet.value === 'wallet') {
    const chosen = offer.value.methods.find((m) => m.id === walletId.value)
    walletId.value = null
    if (chosen) await pay(chosen)
    return
  }
  if (!session.value) return
  busy.value = true
  await delay(600)
  const step = maropay.completeCheckoutAction(session.value.id, 'completed')
  busy.value = false
  if (!step.ok) problem.value = step.error.message
}

function cancelSheet(): void {
  if (busy.value) return
  if (sheet.value === 'wallet') walletId.value = null
  else if (session.value) maropay.completeCheckoutAction(session.value.id, 'abandoned')
}

watch(sheet, async (now, before) => {
  if (now || !before) return
  await nextTick()
  if (done.value) receipt.value?.focus()
  else payButton.value?.focus()
})

watch(done, async (isDone, wasDone) => {
  if (!isDone) return
  kept.clear()
  if (quote.value) { if (session.value?.order) desk.orderedQuote(quote.value, session.value.order.id) }
  else if (request.value) { if (session.value?.order) team.placed(request.value, session.value.order.id) }
  else if (!buyNow.value) cart.clear(channelId.value)
  // The address the order went to moves to the top of the buyer's Recent addresses.
  if (wasDone === false && bookOwner.value && delivery.value === 'ship' && shipToSaved.value) {
    addressBooks.markUsed(channelId.value, bookOwner.value, profile.countries, shipToSaved.value.id)
  }
  // On a store with an account page, whoever just paid is signed in: "Manage your subscription" opens
  // without asking who they are, and the store's chatbot can find the order they just placed.
  if (session.value && storefront.chrome.value.accountHref) shopper.signIn(channelId.value, session.value.customer.email)
  await nextTick()
  // The receipt replaces the long form on the same address: it opens at its top, as a new page would.
  // Not on a reload of the receipt, where the router puts the shopper back where they were.
  if (wasDone === false) window.scrollTo({ top: 0 })
  receipt.value?.focus()
}, { immediate: true })

// A link with `?account=sample` opens the checkout signed in, with something in the cart;
// watched, not read once, so it works from another storefront page too.
watch(() => [route.query.account, channelId.value], () => {
  if (query('account') !== 'sample' || session.value || preview.value) return
  signInSample()
  fillSampleCart()
  const { account: _account, ...rest } = route.query
  void router.replace({ query: rest })
}, { immediate: true })

onMounted(() => {
  const id = query('express')
  if (id && !session.value && storefront.trade.pricesShown.value && !preview.value) void express(id)
})

// ── The tab's icon ───────────────────────────────────────────────────
// The checkout's own icon when the merchant gives it one (the Header layer); the usual one back after.
let iconBefore: string | null = null
function tabIcon(): HTMLLinkElement | null {
  return document.querySelector<HTMLLinkElement>('link[rel~="icon"]')
}
watch(() => (settings.value.header.favicon ? settings.value.header.faviconImage : ''), (src) => {
  const link = tabIcon()
  if (!link) return
  if (iconBefore === null) iconBefore = link.getAttribute('href')
  link.setAttribute('href', src || iconBefore || '')
}, { immediate: true })
onBeforeUnmount(() => {
  if (iconBefore !== null) tabIcon()?.setAttribute('href', iconBefore)
})

// ── The builder's preview ────────────────────────────────────────────
// The builder says which layer the merchant picked: its part of the page is outlined and
// named, scrolled to, and in three steps its step opened. A click on a part picks its layer
// in the builder. Only messages from the builder itself (this app, the parent page) count.
let lit: HTMLElement | null = null
let asked: { part: string | null; label: string } = { part: null, label: '' }
function partElement(part: string): HTMLElement | null {
  const find = (id: string) => document.querySelector<HTMLElement>(`[data-co-part="${CSS.escape(id)}"]`)
  return find(part) ?? (part.includes(':') ? find(part.split(':')[0]!) : null)
}
async function pickOut(part: string | null, label: string): Promise<void> {
  lit?.classList.remove('sf-co-lit')
  lit?.removeAttribute('data-co-label')
  lit = null
  if (!part) return
  const at = stepOfPart(part)
  if (threeSteps.value && at) step.value = at
  await nextTick()
  const el = partElement(part)
  if (!el || el.offsetParent === null) return
  el.classList.add('sf-co-lit')
  el.setAttribute('data-co-label', label)
  lit = el
  el.scrollIntoView({ block: 'center', behavior: 'smooth' })
}
function onBuilderMessage(event: MessageEvent): void {
  if (event.origin !== window.location.origin || event.source !== window.parent) return
  const data = event.data as { type?: string; part?: string | null; label?: string } | null
  if (data?.type !== 'checkout-builder:select') return
  asked = { part: data.part ?? null, label: data.label ?? '' }
  void pickOut(asked.part, asked.label)
}
// The merchant switched the picked part on: it is on the page only now.
watch(settings, () => { if (preview.value && asked.part && !lit?.isConnected) void pickOut(asked.part, asked.label) }, { deep: true, flush: 'post' })
function onPreviewClick(event: MouseEvent): void {
  // A link to another page would take the preview away from the checkout.
  if ((event.target as Element | null)?.closest('a[href]:not([target="_blank"], [href^="#"])')) event.preventDefault()
  const el = (event.target as Element | null)?.closest<HTMLElement>('[data-co-part]')
  if (el?.dataset.coPart) window.parent.postMessage({ type: 'checkout-builder:pick', part: el.dataset.coPart }, window.location.origin)
}
onMounted(() => {
  if (!preview.value || window.parent === window) return
  window.addEventListener('message', onBuilderMessage)
  document.addEventListener('click', onPreviewClick, true)
  window.parent.postMessage({ type: 'checkout-builder:ready' }, window.location.origin)
})
onBeforeUnmount(() => {
  window.removeEventListener('message', onBuilderMessage)
  document.removeEventListener('click', onPreviewClick, true)
})

// ── After the order ──────────────────────────────────────────────────

/** The order's page in the account, where the shopper is signed in by now; only on a demo store with an account page (the others' accounts list no orders). */
const orderHref = computed(() => {
  const number = session.value?.order?.orderNumber
  return number && storefront.demo.value && storefront.chrome.value.accountHref ? `/account/orders/${orderParam(number)}` : null
})

/** A manual method's instructions, from the offer the shopper paid through. */
const instructions = computed(() => (session.value ? offer.value.methods.find((m) => m.id === session.value!.methodId)?.instructions ?? null : null))
const adminLinks = computed(() => {
  const s = session.value
  if (!s?.order || !payment.value) return null
  return {
    order: router.resolve({ name: 'OrderDetail', params: { accountId: accountId.value, orderId: String(s.order.id) } }).href,
    payment: router.resolve({ name: 'MaropayPaymentDetail', params: { accountId: accountId.value, paymentId: payment.value.id } }).href,
  }
})
// Switching a store on is a Maropay job: the store's page there links on to the store editor.
const storePaymentsHref = computed(() => router.resolve({ name: MAROPAY_STORE_ROUTE, params: { accountId: accountId.value, channelId: channelId.value } }).href)
</script>

<template>
  <div class="sf-co" :class="{ 'sf-co--sections': storefront.sectionsDrawing.value }">
    <!-- ── Order placed ─────────────────────────────────────────── -->
    <section v-if="done && session" class="sf-co__done" aria-labelledby="sf-co-done">
      <StorefrontReceipt
        ref="receipt"
        :session="session"
        :payment="payment"
        :instructions="instructions"
        :store-name="storefront.chrome.value.wordmark"
        :home-href="storefront.link('/')"
        :auto-return="!storefront.demo.value"
        :order-href="orderHref"
      />
      <p v-if="nextCharge" class="sf-co__subscribed">
        <v-icon size="18">repeat</v-icon>
        <span>
          Your subscription has started. The next charge is on {{ nextCharge }}.
          <template v-for="line in renewing" :key="line.sku + line.plan!.id">{{ line.product }} renews as {{ stepLabel(line.plan!.renewsAs!) }}, {{ formatMoney(renewalCharge(line)) }} per delivery. </template>
          <StorefrontAnchor href="/account" class="sf-co__manage">Manage your subscription</StorefrontAnchor>
        </span>
      </p>
      <p v-if="adminLinks" class="sf-co__demo">
        <strong>What the merchant sees:</strong>{{ ' ' }}
        <a :href="adminLinks.order" target="_blank" rel="noopener">the order in Commerce</a>
        <!-- A store shown to prospects links to Maropay only for a payment Maropay took. -->
        <template v-if="!storefront.demo.value || payment?.provider === 'maropay'">
          · <a :href="adminLinks.payment" target="_blank" rel="noopener">the payment in Maropay</a>
        </template>
      </p>
    </section>

    <!-- ── Prices for approved trade buyers only ───────────────────── -->
    <section v-else-if="!storefront.trade.pricesShown.value && !preview" class="sf-co__empty">
      <h1 class="sf-page-title">Checkout</h1>
      <StorefrontPricesHidden centered />
    </section>

    <!-- ── Nothing to buy ───────────────────────────────────────── -->
    <section v-else-if="!lineItems.length" class="sf-co__empty">
      <template v-if="unbuyable">
        <h1 class="sf-page-title">Choose a {{ buyNow!.product.detail!.options.map((o) => o.name.toLowerCase()).join(' and ') }} first</h1>
        <StorefrontAnchor :href="editHref" class="sf-button">Back to {{ buyNow!.product.name }}</StorefrontAnchor>
      </template>
      <template v-else-if="storefront.sectionsDrawing.value">
        <h1 class="sf-page-title">Your cart is empty</h1>
        <StorefrontAnchor href="/collections/all" class="sf-button">Start shopping</StorefrontAnchor>
      </template>
      <template v-else>
        <h1 class="sf-page-title">Your Shopping Cart is Empty!</h1>
        <StorefrontAnchor href="/" class="sf-button">Start Shopping!</StorefrontAnchor>
      </template>
    </section>

    <!-- ── Checkout ─────────────────────────────────────────────── -->
    <template v-else>
      <h1 class="sr-only">Checkout</h1>
      <div class="sf-co__layout">
        <form class="sf-co__form" novalidate @submit.prevent="submit">
          <StorefrontCheckoutLogo v-if="logoAt('form')" :image="settings.header.logoImage" :alignment="settings.header.logoAlignment" />

          <!-- The builder's preview takes no payment: said at the top, whichever button was pressed. -->
          <p v-if="previewNote" id="sf-co-preview-note" class="sf-co__alert sf-co__alert--info" role="status" tabindex="-1">
            <v-icon size="18" aria-hidden="true">info</v-icon>
            <span>This is the checkout builder’s preview, so nothing is charged.</span>
          </p>

          <!-- Three steps: where the shopper is, and a way back to a step done. -->
          <nav v-if="threeSteps && settings.progress.visible" class="sf-co__progress" aria-label="Checkout steps" data-co-part="progress">
            <ol>
              <li v-for="(s, i) in CHECKOUT_STEPS" :key="s.id" :class="{ 'is-done': i < stepIndex, 'is-current': i === stepIndex }">
                <button v-if="i < stepIndex" type="button" class="sf-co__progress-step" @click="goTo(s.id)">
                  <v-icon size="18" aria-hidden="true">circle-check</v-icon>{{ s.label }}<span class="sr-only">, done</span>
                </button>
                <span v-else class="sf-co__progress-step" :aria-current="i === stepIndex ? 'step' : undefined">
                  <span class="sf-co__progress-num" aria-hidden="true">{{ i + 1 }}</span>{{ s.label }}
                </span>
              </li>
            </ol>
          </nav>

          <section v-if="expressMethods.length && onStep('customer')" class="sf-co__express" aria-labelledby="sf-co-express" data-co-part="express">
            <h2 id="sf-co-express" class="sf-co__express-title">Express checkout</h2>
            <StorefrontExpressButtons :methods="expressMethods" :disabled="busy" @pick="express" />
            <p class="sf-or">OR</p>
          </section>

          <!-- Three steps, past the first: what was given so far, each with a way to change it. -->
          <dl v-if="threeSteps && step !== 'customer'" class="sf-co__review">
            <div>
              <dt>Contact</dt>
              <dd>{{ contact.email }}</dd>
              <dd><button type="button" class="sf-co__review-change" @click="goTo('customer')">Change<span class="sr-only"> contact</span></button></dd>
            </div>
            <div v-if="delivery === 'ship'">
              <dt>Ship to</dt>
              <dd>{{ shipTo || 'Not chosen yet' }}</dd>
              <dd><button type="button" class="sf-co__review-change" @click="goTo('customer')">Change<span class="sr-only"> address</span></button></dd>
            </div>
            <div v-if="step === 'payment'">
              <dt>Delivery</dt>
              <dd>{{ chosenDelivery.name }} · {{ priceText(chosenDelivery) }}</dd>
              <dd><button type="button" class="sf-co__review-change" @click="goTo('delivery')">Change<span class="sr-only"> delivery</span></button></dd>
            </div>
          </dl>

          <section v-show="onStep('customer')" class="sf-co__step" aria-labelledby="sf-co-contact" data-co-part="customer">
            <h2 id="sf-co-contact" class="sf-co__step-title" tabindex="-1"><span class="sf-co__num" aria-hidden="true">1</span> Contact</h2>
            <!-- Nobody signed in: the store's sample account is one press away, with its saved addresses. -->
            <p v-if="!signedInEmail" class="sf-co__signin" data-co-part="sign-in">
              Have an account?
              <button type="button" class="sf-co__signin-btn" @click="signInSample">Sign in as {{ sampleAccount.label }}</button>
            </p>
            <p v-if="buyer" class="sf-co__trade">
              <v-icon size="18" aria-hidden="true">building-2</v-icon>
              <span>Trade order for <strong>{{ buyer.company.name }}</strong><template v-if="storefront.trade.discount.value">, at your trade prices</template>.</span>
            </p>
            <div class="sf-co__fields" data-co-part="email">
              <div class="sf-field">
                <label for="sf-co-email">Email</label>
                <input
                  id="sf-co-email"
                  v-model="contact.email"
                  class="sf-input"
                  type="email"
                  autocomplete="email"
                  :readonly="!!buyer"
                  :aria-invalid="!!errorFor('email')"
                  :aria-describedby="errorFor('email') ? 'sf-co-email-err' : buyer ? 'sf-co-email-note' : undefined"
                >
                <span v-if="errorFor('email')" id="sf-co-email-err" class="sf-field__error">{{ errorFor('email') }}</span>
                <span v-else-if="buyer" id="sf-co-email-note" class="sf-co__hint sf-muted">The email your business account is in. Sign out to order with another.</span>
              </div>
              <div v-if="settings.customer.confirmEmail && !buyer" class="sf-field">
                <label for="sf-co-email2">Confirm email</label>
                <input
                  id="sf-co-email2"
                  v-model="contact.confirm"
                  class="sf-input"
                  type="email"
                  autocomplete="email"
                  :aria-invalid="!!errorFor('confirmEmail')"
                  :aria-describedby="errorFor('confirmEmail') ? 'sf-co-email2-err' : undefined"
                >
                <span v-if="errorFor('confirmEmail')" id="sf-co-email2-err" class="sf-field__error">{{ errorFor('confirmEmail') }}</span>
              </div>
            </div>
            <label v-if="settings.customer.newsletter.visible" class="sf-co__check" data-co-part="newsletter">
              <input v-model="contact.news" type="checkbox">
              {{ newsletterLabel }}
            </label>

            <div class="sf-co__addresses" data-co-part="addresses">
              <StorefrontAddressBook
                v-if="bookOwner"
                v-model:ship-to="shipToSaved"
                v-model:bill-to="billToSaved"
                v-model:editing="addressOpen"
                :channel-id="channelId"
                :owner="bookOwner"
                :kept="keptAddresses"
                :countries="profile.countries"
                :pickup="delivery === 'pickup'"
                :error="errorFor('shipTo')"
                :search-from="settings.customer.savedAddresses.searchFrom"
                :recent-first="settings.customer.savedAddresses.recentFirst"
                :save-new="settings.customer.savedAddresses.saveNew"
              />
              <template v-else>
                <h3 class="sf-co__sub">{{ delivery === 'pickup' ? 'Your details' : 'Delivery address' }}</h3>
                <div class="sf-co__grid">
                  <div class="sf-field">
                    <label for="sf-co-first">First name</label>
                    <input id="sf-co-first" v-model="address.firstName" class="sf-input" autocomplete="given-name" :aria-invalid="!!errorFor('firstName')" :aria-describedby="errorFor('firstName') ? 'sf-co-first-err' : undefined">
                    <span v-if="errorFor('firstName')" id="sf-co-first-err" class="sf-field__error">{{ errorFor('firstName') }}</span>
                  </div>
                  <div class="sf-field">
                    <label for="sf-co-last">Last name</label>
                    <input id="sf-co-last" v-model="address.lastName" class="sf-input" autocomplete="family-name" :aria-invalid="!!errorFor('lastName')" :aria-describedby="errorFor('lastName') ? 'sf-co-last-err' : undefined">
                    <span v-if="errorFor('lastName')" id="sf-co-last-err" class="sf-field__error">{{ errorFor('lastName') }}</span>
                  </div>
                  <div v-if="settings.customer.company.visible" class="sf-field sf-co__full">
                    <label for="sf-co-company">Company{{ settings.customer.company.required ? '' : ' (optional)' }}</label>
                    <input id="sf-co-company" v-model="address.company" class="sf-input" autocomplete="organization" :aria-invalid="!!errorFor('company')" :aria-describedby="errorFor('company') ? 'sf-co-company-err' : undefined">
                    <span v-if="errorFor('company')" id="sf-co-company-err" class="sf-field__error">{{ errorFor('company') }}</span>
                  </div>
                  <template v-if="delivery === 'ship'">
                    <label class="sf-field sf-co__full">
                      Country
                      <select v-model="address.country" class="sf-input" autocomplete="country-name">
                        <option v-for="country in countries" :key="country">{{ country }}</option>
                      </select>
                    </label>
                    <div class="sf-field sf-co__full">
                      <label for="sf-co-addr">Address</label>
                      <input id="sf-co-addr" v-model="address.address1" class="sf-input" autocomplete="address-line1" :aria-invalid="!!errorFor('address1')" :aria-describedby="errorFor('address1') ? 'sf-co-addr-err' : undefined">
                      <span v-if="errorFor('address1')" id="sf-co-addr-err" class="sf-field__error">{{ errorFor('address1') }}</span>
                    </div>
                    <div class="sf-field">
                      <label for="sf-co-city">City</label>
                      <input id="sf-co-city" v-model="address.city" class="sf-input" autocomplete="address-level2" :aria-invalid="!!errorFor('city')" :aria-describedby="errorFor('city') ? 'sf-co-city-err' : undefined">
                      <span v-if="errorFor('city')" id="sf-co-city-err" class="sf-field__error">{{ errorFor('city') }}</span>
                    </div>
                    <div :class="{ 'sf-co__pair': profile.regionLabel }">
                      <div v-if="profile.regionLabel" class="sf-field">
                        <label for="sf-co-region">{{ profile.regionLabel }}{{ regionRequired(address.country) ? '' : ' (optional)' }}</label>
                        <input id="sf-co-region" v-model="address.region" class="sf-input" autocomplete="address-level1" :aria-invalid="!!errorFor('region')" :aria-describedby="errorFor('region') ? 'sf-co-region-err' : undefined">
                        <span v-if="errorFor('region')" id="sf-co-region-err" class="sf-field__error">{{ errorFor('region') }}</span>
                      </div>
                      <div class="sf-field">
                        <label for="sf-co-post">{{ postcodeLabel }}</label>
                        <input id="sf-co-post" v-model="address.postcode" class="sf-input" autocomplete="postal-code" :aria-invalid="!!errorFor('postcode')" :aria-describedby="errorFor('postcode') ? 'sf-co-post-err' : undefined">
                        <span v-if="errorFor('postcode')" id="sf-co-post-err" class="sf-field__error">{{ errorFor('postcode') }}</span>
                      </div>
                    </div>
                  </template>
                </div>
              </template>
            </div>
            <button v-if="threeSteps" type="submit" class="sf-button sf-button--block" data-co-part="customer-continue">Continue to delivery</button>
          </section>

          <section v-show="onStep('delivery')" class="sf-co__step" aria-labelledby="sf-co-delivery" data-co-part="delivery">
            <h2 id="sf-co-delivery" class="sf-co__step-title" tabindex="-1"><span class="sf-co__num" aria-hidden="true">2</span> Delivery</h2>
            <div class="sf-co__methods" role="radiogroup" aria-label="Delivery method" data-co-part="delivery-list">
              <label v-for="m in deliveryChoices" :key="m.id" class="sf-co__choice" :class="{ 'is-selected': deliveryId === m.id }">
                <input v-model="deliveryId" type="radio" name="sf-co-delivery" :value="m.id">
                <v-icon size="20" aria-hidden="true">{{ DELIVERY_ICONS[m.id] }}</v-icon>
                <span><strong>{{ m.name }}</strong><span class="sf-muted">{{ m.time }}</span></span>
                <span class="sf-co__choice-price">{{ priceText(m) }}</span>
              </label>
            </div>
            <div v-if="optionsShown.length" class="sf-co__options" data-co-part="options">
              <template v-for="id in optionsShown" :key="id">
                <label v-if="id === 'signature'" class="sf-co__check" data-co-part="signature">
                  <input v-model="signature" type="checkbox">
                  Ask for a signature on delivery
                </label>
                <div v-else-if="id === 'purchase-order'" class="sf-field" data-co-part="purchase-order">
                  <label for="sf-co-po">PO number (optional)</label>
                  <input id="sf-co-po" v-model="poNumber" class="sf-input" maxlength="40" autocomplete="off" aria-describedby="sf-co-po-note">
                  <span id="sf-co-po-note" class="sf-co__hint sf-muted">Your own purchase order number. It goes on the order.</span>
                  <div v-if="ownFields.length" class="mt-4 d-flex flex-column ga-4"><StorefrontOwnFields v-model="own" :fields="ownFields" :problems="attempted ? ownProblems : {}" id-prefix="sf-co-own" /></div>
                </div>
                <div v-else class="sf-field" data-co-part="instructions">
                  <label for="sf-co-notes">Delivery instructions{{ settings.options.instructions.required ? '' : ' (optional)' }}</label>
                  <textarea
                    id="sf-co-notes"
                    v-model="deliveryInstructions"
                    class="sf-input sf-co__notes"
                    rows="3"
                    maxlength="300"
                    :aria-invalid="!!errorFor('instructions')"
                    :aria-describedby="[errorFor('instructions') ? 'sf-co-notes-err' : '', settings.options.instructions.help.trim() ? 'sf-co-notes-help' : ''].filter(Boolean).join(' ') || undefined"
                  ></textarea>
                  <span v-if="settings.options.instructions.help.trim()" id="sf-co-notes-help" class="sf-co__hint sf-muted">{{ settings.options.instructions.help }}</span>
                  <span v-if="errorFor('instructions')" id="sf-co-notes-err" class="sf-field__error">{{ errorFor('instructions') }}</span>
                </div>
              </template>
            </div>
            <button v-if="threeSteps" type="submit" class="sf-button sf-button--block" data-co-part="delivery-continue">Continue to payment</button>
          </section>

          <fieldset id="sf-co-payment" v-show="onStep('payment')" class="sf-co__step sf-co__payment" tabindex="-1" data-co-part="payment">
            <legend class="sf-co__step-title"><span class="sf-co__num" aria-hidden="true">3</span> Payment</legend>
            <p class="sf-co__note sf-muted"><v-icon size="14">lock</v-icon> All payments are secure and encrypted.</p>

            <StorefrontPaymentOptions v-if="options.length" v-model:method-id="methodId" :options="options" :pay-button="offer.payButton" :total="total" name="sf-co-method">
              <template #card>
                <StorefrontCardFields
                  v-model:card="card"
                  id-prefix="sf-co"
                  :errors="{ number: errorFor('card.number'), expiry: errorFor('card.expiry'), cvc: errorFor('card.cvc') }"
                  test-cards
                />
              </template>
            </StorefrontPaymentOptions>
            <!-- The store takes payments, but its checkout shows no way to pay: the shopper is told to get in touch. -->
            <div v-else-if="allSwitchedOff" class="sf-co__none">
              <p><strong>No way to pay is available right now.</strong></p>
              <p class="sf-muted sf-co__none-note">Contact {{ storeName }} to place your order.</p>
            </div>
            <!-- No provider at all: nothing to choose, nothing to press. -->
            <div v-else class="sf-co__none">
              <p><strong>{{ storeName }} isn’t taking online payments yet.</strong></p>
              <p class="sf-muted sf-co__none-note">
                Connect a provider or activate Maropay on the store’s
                <a :href="storePaymentsHref" target="_blank" rel="noopener">Payments page</a> and this checkout follows.
              </p>
            </div>
          </fieldset>

          <template v-if="onStep('payment')">
            <div v-if="settings.payment.terms === 'required'" class="sf-co__consent" data-co-part="payment:terms">
              <label class="sf-co__check sf-co__check--top">
                <input
                  id="sf-co-terms"
                  v-model="termsAgreed"
                  type="checkbox"
                  :aria-invalid="!!errorFor('terms')"
                  :aria-describedby="errorFor('terms') ? 'sf-co-terms-err' : undefined"
                >
                <span>
                  I agree to the
                  <a v-if="termsHref" :href="termsHref" target="_blank" rel="noopener">terms and conditions<span class="sf-co__hidden"> (opens in a new tab)</span></a>
                  <template v-else>terms and conditions</template>
                  of {{ storeName }}.
                </span>
              </label>
              <span v-if="errorFor('terms')" id="sf-co-terms-err" class="sf-field__error">{{ errorFor('terms') }}</span>
            </div>

            <div v-if="recurring.length" class="sf-co__consent">
              <label class="sf-co__check sf-co__check--top">
                <input
                  id="sf-co-consent"
                  v-model="consent"
                  type="checkbox"
                  :aria-invalid="!!errorFor('consent')"
                  :aria-describedby="errorFor('consent') ? 'sf-co-consent-err' : undefined"
                >
                <span>
                  I agree that {{ storeName }} charges my payment method {{ recurringText }} until I cancel.
                  <template v-for="plan in commitments" :key="plan.id">I can cancel the {{ plan.name }} after my {{ ordinal(plan.minOrders!) }} delivery. </template>
                  My payment method is saved for these charges.
                </span>
              </label>
              <span v-if="errorFor('consent')" id="sf-co-consent-err" class="sf-field__error">{{ errorFor('consent') }}</span>
              <!-- A new tab, so what is typed here stays. -->
              <p v-if="subscriptionPolicy?.policyText || subscriptionPolicy?.termsLink" class="sf-co__terms">
                {{ useSubscriptionsStore().promiseOn(channelId, subscriptionPolicy.policyText) }}
                <a v-if="subscriptionPolicy.termsLink" :href="router.resolve(storefront.link(subscriptionPolicy.termsLink)).href" target="_blank" rel="noopener">
                  Subscription terms<span class="sf-co__hidden"> (opens in a new tab)</span>
                </a>
              </p>
            </div>

            <div v-if="message" class="sf-co__alert" role="alert">
              <v-icon size="18">circle-alert</v-icon>
              <span>{{ message }}</span>
            </div>

            <!-- A trade order below the store's minimum: said here, and the button places nothing. -->
            <div v-if="shortfall" id="sf-co-min" class="sf-co__alert" role="alert" tabindex="-1">
              <v-icon size="18" aria-hidden="true">circle-alert</v-icon>
              <span>{{ shortText }} <StorefrontAnchor href="/quick-order">Add more with Quick order</StorefrontAnchor></span>
            </div>

            <!-- More than the buyer may order alone: who can, and the button places nothing. -->
            <div v-if="askWhy" id="sf-co-ask" class="sf-co__alert" role="alert" tabindex="-1">
              <v-icon size="18" aria-hidden="true">user-check</v-icon>
              <span>{{ askWhy }} <template v-if="quote">Your company’s admin can order it from the quote.</template><StorefrontAnchor v-else href="/cart-page">Send it for approval from your cart</StorefrontAnchor></span>
            </div>

            <!-- More than is in stock: which items, and the button places nothing. -->
            <div v-if="outOfStock.length" id="sf-co-stock" class="sf-co__alert" role="alert" tabindex="-1">
              <v-icon size="18" aria-hidden="true">circle-alert</v-icon>
              <span>{{ outOfStock.join(' ') }} <StorefrontAnchor :href="editHref">{{ buyNow ? 'Change the quantity' : 'Change your cart' }}</StorefrontAnchor></span>
            </div>

            <!-- data-sf-clear: the chat launcher on a phone steps aside while it would cover the pay button (StorefrontChat). -->
            <StorefrontPayButton
              v-if="options.length"
              ref="payButton"
              data-sf-clear
              :label="busy ? 'Processing…' : deposit ? `Pay ${formatMoney(deposit.now)} deposit` : payButtonText(method, offer.payButton, total, formatMoney)"
              :busy="busy"
              :secured="method?.providerId === 'maropay'"
            />
          </template>
          <p class="sr-only" role="status">{{ busy ? 'Processing your payment' : '' }}</p>
        </form>

        <aside class="sf-co__summary" aria-labelledby="sf-co-summary" data-co-part="summary">
          <StorefrontCheckoutLogo v-if="logoAt('summary')" :image="settings.header.logoImage" :alignment="settings.header.logoAlignment" />
          <div class="sf-co__summary-head">
            <h2 id="sf-co-summary" class="sf-co__summary-title">Order summary</h2>
            <StorefrontAnchor :href="editHref" class="sf-co__edit">{{ buyNow ? 'Edit' : 'Edit cart' }}</StorefrontAnchor>
          </div>
          <ul v-if="settings.summary.lines" class="sf-co__lines">
            <li v-for="line in shownLines" :key="line.sku + (line.plan?.id ?? '')">
              <span class="sf-co__thumb" aria-hidden="true">
                <img v-if="imageFor(line)" :src="imageFor(line)" alt="" class="sf-co__thumb-image">
                <v-icon v-else size="22">{{ iconFor(line) }}</v-icon>
                <span class="sf-co__qty">{{ line.qty }}</span>
              </span>
              <span class="sf-co__line-name">
                {{ line.product }}<span class="sr-only">, quantity {{ line.qty }}</span>
                <StorefrontLineText v-if="variantText(line)" :text="variantText(line)" :unbroken="storefront.sellsParts.value" class="sf-co__line-plan" :class="{ 'sf-co__line-part': storefront.sellsParts.value }" />
                <span v-if="line.plan" class="sf-co__line-plan">{{ line.plan.name }} · {{ deliveryText({ qty: line.qty, plan: line.plan }) }}</span>
                <span v-if="line.plan?.renewsAs" class="sf-co__line-plan">{{ renewsAsLine(line.plan.renewsAs, currency, formatMoney, line.qty) }}</span>
              </span>
              <span>{{ formatMoney(lineTotal(line, currency)) }}</span>
            </li>
          </ul>
          <dl class="sf-co__sums">
            <div><dt>Subtotal{{ exTax }} · {{ itemCount }} {{ itemCount === 1 ? 'item' : 'items' }}</dt><dd>{{ formatMoney(subtotal) }}</dd></div>
            <div><dt>Shipping</dt><dd>{{ priceText(chosenDelivery) }}</dd></div>
            <div v-if="code.discount.value" class="sf-co__discount">
              <dt>Discount · {{ code.discount.value.code }}, {{ code.label.value }}</dt><dd>−{{ formatMoney(code.discount.value.amount) }}</dd>
            </div>
            <div v-if="tax && !tax.included" class="sf-co__tax">
              <dt>{{ taxLabel(tax) }}</dt><dd>{{ tax.exempt ? 'None' : formatMoney(taxAmount(tax, currency)) }}</dd>
            </div>
            <div class="sf-co__grand"><dt>Total</dt><dd><span v-if="!storefront.ownMoneyFormat.value" class="sf-muted sf-co__currency">{{ currency }}</span> {{ formatMoney(total) }}</dd></div>
            <template v-if="deposit">
              <div class="sf-co__grand"><dt>Deposit now, {{ deposit.percent }}%</dt><dd>{{ formatMoney(deposit.now) }}</dd></div>
              <div><dt>On your invoice, due {{ invoiceDate(deposit.restDue) }}</dt><dd>{{ formatMoney(deposit.rest) }}</dd></div>
            </template>
            <div v-for="charge in recurring" :key="charge.interval" class="sf-co__recurring">
              <dt>Then {{ charge.interval }}</dt><dd>{{ formatMoney(charge.amount) }}</dd>
            </div>
          </dl>
          <p v-if="tax?.included" class="sf-co__code-note sf-muted">Includes {{ formatMoney(taxAmount(tax, currency)) }} {{ tax.label }}.</p>
          <p v-else-if="tax?.exempt" class="sf-co__code-note sf-muted">Your company buys without tax<template v-if="tax.exempt.number">, by certificate <span class="text-no-wrap">{{ tax.exempt.number }}</span></template>.</p>
          <p v-else-if="storefront.trade.taxChecking.value" class="sf-co__code-note sf-muted">We are checking your tax certificate. Until then we add tax.</p>
          <StorefrontDiscountCode
            v-if="settings.summary.discountCode && !settled && (code.offered.value || code.applied.value)"
            v-model:typed="code.typed.value"
            id-prefix="sf-co"
            class="sf-co__code"
            :applied="code.discount.value ? code.applied.value : ''"
            :problem="code.notice.value"
            :saving="code.discount.value ? formatMoney(code.discount.value.amount) : ''"
            @apply="code.apply"
            @remove="code.remove"
          />
          <p v-if="code.discount.value && recurring.length" class="sf-co__code-note sf-muted">The code lowers this order. Later deliveries are charged at the plan’s price.</p>
        </aside>
      </div>
    </template>

    <StorefrontCheckoutSheet
      v-if="sheet"
      :kind="sheet"
      :method="sheetMethod"
      :store-name="storeName"
      :total="total"
      :email="customer.email"
      :ship-to="shipTo"
      :instalment="sheetInstalment"
      :busy="busy"
      @confirm="confirmSheet"
      @cancel="cancelSheet"
    />
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. */
.sf-co {
  max-width: 1100px;
  margin: 0 auto;
  padding: 8px 24px 0;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.sf-co__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 400px;
  gap: 48px;
  align-items: start;
}

.sf-co__form {
  display: flex;
  flex-direction: column;
  gap: 32px;
  min-width: 0;
}

.sf-co__express {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sf-co__express-title {
  margin: 0;
  text-align: center;
  font-size: 16px;
  font-weight: 600;
}

.sf-co__step {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.sf-co__step-title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  padding: 0;
  font-size: 20px;
  font-weight: 700;
}

/* A legend only lays out like a heading as a block. */
legend.sf-co__step-title {
  float: left;
  width: 100%;
}

.sf-co__num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--sf-brand, #121011);
  /* A light brand colour takes dark numbers. */
  color: var(--sf-on-brand, var(--sf-bg, #ffffff));
  font-size: 13px;
  font-weight: 700;
}

.sf-co__check {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.sf-co__signin {
  margin: 0;
  font-size: 14px;
}

.sf-co__signin-btn {
  min-height: 32px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.sf-co__signin-btn:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-co__methods {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sf-co__choice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--sf-input-border, #c9c9c9);
  border-radius: var(--sf-corner, 8px);
  cursor: pointer;
}

.sf-co__choice > span {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 14px;
}

/* A method's price (or the store's free label), at the end of its row. */
.sf-co__choice-price {
  margin-left: auto;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
}

.sf-co__choice.is-selected {
  border-color: var(--sf-brand, #121011);
  box-shadow: inset 0 0 0 1px var(--sf-brand, #121011);
}

.sf-co__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.sf-co__full {
  grid-column: 1 / -1;
}

.sf-co__pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.sf-co__note {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: -8px 0 0;
  font-size: 13px;
}

.sf-co__choice input {
  width: 18px;
  height: 18px;
  margin: 0;
  flex-shrink: 0;
  accent-color: var(--sf-brand, #121011);
}

.sf-co__choice input:focus-visible,
.sf-co__check input:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-co__alert {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px 16px;
  border-radius: var(--sf-corner, 8px);
  background: #fdecea;
  color: #8a1c13;
  font-size: 14px;
  line-height: 20px;
}

.sf-co__alert--info {
  background: #eef4fb;
  color: #123a63;
}

.sf-co__alert a {
  text-decoration: underline;
}

.sf-co__alert:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

/* An approved trade buyer's order says so, on the theme's quiet surface. */
.sf-co__trade {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 0;
  padding: 12px 14px;
  border-radius: var(--sf-corner, 8px);
  background: var(--sf-surface, #f7f7f5);
  color: var(--sf-text, #121011);
  font-size: 14px;
  line-height: 20px;
}

.sf-co__hint {
  font-size: 13px;
  font-weight: 400;
}

.sf-input[readonly] {
  background: var(--sf-surface, #f7f7f5);
}

.sf-co__summary {
  position: sticky;
  top: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 24px;
  border-radius: var(--sf-corner, 8px);
  /* The checkout builder's summary colour and picture, when the merchant sets them. */
  background-color: var(--sf-co-summary-bg, var(--sf-surface, #f7f7f5));
  background-image: var(--sf-co-summary-image, none);
  background-position: center;
  background-size: cover;
}

/* A theme on the sections drawing sets its headings' weight and case (a serif at its
   own weight); every other theme keeps the bold title it always had. */
.sf-page-title {
  font-weight: var(--sf-heading-weight, 700);
  text-transform: var(--sf-heading-case, none);
}


.sf-co__summary-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.sf-co__summary-title {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
}

.sf-co__edit {
  font-size: 14px;
  text-decoration: underline !important;
}

.sf-co__lines {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sf-co__lines li {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  font-size: 14px;
}

.sf-co__thumb-image {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  object-fit: cover;
}

.sf-co__thumb {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  aspect-ratio: 1;
  border: 1px solid #e3e3e0;
  border-radius: var(--sf-corner, 6px);
  background: #ffffff;
  color: #8a8780;
}

.sf-co__qty {
  position: absolute;
  top: -8px;
  right: -8px;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  background: #5f5f5f;
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  line-height: 20px;
  text-align: center;
}

.sf-co__sums {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding-top: 16px;
  border-top: 1px solid #e3e3e0;
  font-size: 14px;
}

.sf-co__sums div {
  display: flex;
  justify-content: space-between;
  gap: 16px;
}

/* An amount stays whole: "−$19.60", never "−" over "$19.60". */
.sf-co__sums dd {
  margin: 0;
  white-space: nowrap;
}

.sf-co__grand {
  padding-top: 12px;
  border-top: 1px solid #e3e3e0;
  font-size: 18px;
  font-weight: 700;
}

.sf-co__currency {
  font-size: 12px;
  font-weight: 500;
}

/* A line bought on a plan says so under its name. */
.sf-co__line-plan {
  display: block;
  font-size: 12px;
  color: var(--sf-muted, #5f5f5f);
}

/* A part's number reads in even figures. */
.sf-co__line-part {
  font-variant-numeric: tabular-nums;
}

.sf-co__recurring {
  color: var(--sf-muted, #5f5f5f);
}

.sf-co__consent {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* Under the consent, level with its words: the box is 18px and its gap is the label's. */
.sf-co__terms {
  margin: 0;
  color: var(--sf-muted, #5f5f5f);
  font-size: 14px;
  line-height: 20px;
}

.sf-co__terms a {
  color: var(--sf-text, #121011);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.sf-co__hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

/* A label of several lines keeps its box level with the first one. */
.sf-co__check--top {
  align-items: flex-start;
}

.sf-co__check--top input {
  width: 18px;
  height: 18px;
  margin: 1px 0 0;
  flex-shrink: 0;
  accent-color: var(--sf-brand, #121011);
}

.sf-co__subscribed {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 14px;
}

.sf-co__done,
.sf-co__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  max-width: 560px;
  margin: 24px auto 0;
  text-align: center;
}

.sf-co__none {
  padding: 16px 20px;
  border: 1px dashed #b6b6b6;
  border-radius: var(--sf-corner, 8px);
  font-size: 14px;
}

.sf-co__none p {
  margin: 0;
}

.sf-co__none-note {
  margin-top: 6px !important;
  font-size: 13px;
}

.sf-co__none a {
  text-decoration: underline;
}

.sf-co__discount {
  font-weight: 600;
}

.sf-co__code {
  margin-top: 16px;
}

.sf-co__code-note {
  margin: 8px 0 0;
  font-size: 13px;
}

.sf-co__manage {
  text-decoration: underline;
  white-space: nowrap;
}

.sf-co__demo {
  margin: 16px 0 0;
  padding: 12px 16px;
  border: 1px dashed #b6b6b6;
  border-radius: var(--sf-corner, 8px);
  font-size: 13px;
}

.sf-co__demo a {
  text-decoration: underline;
}

/* ── What the checkout builder adds ───────────────────────────────── */
.sf-co__fields,
.sf-co__addresses,
.sf-co__options {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sf-co__sub {
  margin: 8px 0 0;
  font-size: 16px;
  font-weight: 600;
}

.sf-co__notes {
  height: auto;
  min-height: 88px;
  padding-block: 12px;
  resize: vertical;
}

/* A step's heading takes focus when the step opens; the ring is for the keyboard's own focus. */
.sf-co__step-title:focus:not(:focus-visible),
.sf-co__payment:focus:not(:focus-visible) {
  outline: none;
}

.sf-co__progress ol {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sf-co__progress li {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.sf-co__progress li + li::before {
  content: '';
  width: 24px;
  height: 1px;
  background: var(--sf-input-border, #c9c9c9);
}

.sf-co__progress-step {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
}

.sf-co__progress li:not(.is-done, .is-current) .sf-co__progress-step {
  color: var(--sf-muted, #6b6b6b);
}

.sf-co__progress .is-current .sf-co__progress-step {
  font-weight: 700;
}

button.sf-co__progress-step {
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.sf-co__progress-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: 1px solid currentColor;
  border-radius: 50%;
  font-size: 12px;
  font-weight: 700;
}

.sf-co__progress .is-current .sf-co__progress-num {
  border-color: var(--sf-brand, #121011);
  background: var(--sf-brand, #121011);
  color: var(--sf-bg, #ffffff);
}

.sf-co__review {
  margin: 0;
  border: 1px solid var(--sf-input-border, #c9c9c9);
  border-radius: var(--sf-corner, 8px);
}

.sf-co__review > div {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr) auto;
  gap: 4px 12px;
  align-items: baseline;
  padding: 12px 16px;
  font-size: 14px;
}

.sf-co__review > div + div {
  border-top: 1px solid var(--sf-input-border, #c9c9c9);
}

.sf-co__review dt {
  color: var(--sf-muted, #6b6b6b);
}

.sf-co__review dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.sf-co__review-change {
  min-height: 32px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.sf-co__review-change:focus-visible,
button.sf-co__progress-step:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

/* The checkout's own look from its builder (checkoutLookVars): headings, secondary buttons and links. */
.sf-co__step-title,
.sf-co__summary-title,
.sf-co__express-title {
  font-family: var(--sf-heading-font, system-ui), -apple-system, 'Segoe UI', Roboto, sans-serif;
}

.sf-co__num {
  font-family: var(--sf-body-font, system-ui), -apple-system, 'Segoe UI', Roboto, sans-serif;
}

.sf-co__step-title,
.sf-co__summary-title,
.sf-co__express-title,
.sf-co__sub {
  color: var(--sf-co-heading-color, inherit);
}

.sf-co :deep(.sf-button--secondary) {
  border-color: var(--sf-co-secondary-border, currentColor);
  background: var(--sf-co-secondary-bg, transparent);
  color: var(--sf-co-secondary-ink, var(--sf-text, #121011)) !important;
}

/* The terms link reads as a link, as the subscription terms' does. */
.sf-co__consent a {
  text-decoration: underline !important;
  text-underline-offset: 3px;
}

.sf-co__edit,
.sf-co__signin-btn,
.sf-co__review-change,
button.sf-co__progress-step,
.sf-co__consent a,
.sf-co__none-note a {
  color: var(--sf-co-link, inherit);
}

/* The checkout builder's preview: the layer the merchant picked, outlined and named. */
:global(.sf-co-lit) {
  position: relative;
  outline: 2px solid var(--accent-default, #0071a8) !important;
  outline-offset: 4px;
}

:global(.sf-co-lit::before) {
  content: attr(data-co-label);
  position: absolute;
  top: -30px;
  left: -6px;
  z-index: 5;
  padding: 2px 8px;
  border-radius: 4px 4px 0 0;
  background: var(--accent-default, #0071a8);
  color: var(--accent-on, #ffffff);
  font: 600 12px/18px Inter, system-ui, sans-serif;
  letter-spacing: 0;
  text-transform: none;
  white-space: nowrap;
  pointer-events: none;
}

/* ── The sections drawing ─────────────────────────────────────────
   The store's own measure, so the form lines up with the logo and every other page;
   headings in the theme's heading type; the payment options, the card form and the
   card's tile drawn in the theme's colours and corners instead of the app's. */
.sf-co--sections {
  max-width: var(--sf-measure, 1200px);
  padding-inline: var(--sf-gutter, 24px);
}

.sf-co--sections .sf-co__step-title,
.sf-co--sections .sf-co__summary-title,
.sf-co--sections .sf-co__express-title {
  font-family: var(--sf-heading-font, system-ui), Georgia, serif;
  font-weight: var(--sf-heading-weight, 700);
  text-transform: var(--sf-heading-case, none);
  letter-spacing: 0;
}

.sf-co--sections .sf-co__step-title {
  font-size: 26px;
  line-height: 1.2;
}

.sf-co--sections .sf-co__summary-title {
  font-size: 24px;
  line-height: 1.2;
}

.sf-co--sections .sf-co__express-title {
  font-size: 20px;
}

.sf-co--sections .sf-co__num {
  border-radius: var(--sf-corner, 50%);
  font-family: var(--sf-body-font, system-ui), system-ui, sans-serif;
}

.sf-co--sections .sf-co__thumb {
  border-color: var(--sf-divider, #e3e3e0);
  background: var(--sf-surface, #ffffff);
  color: var(--sf-muted, #8a8780);
}

.sf-co--sections .sf-co__sums,
.sf-co--sections .sf-co__grand {
  border-top-color: var(--sf-divider, #e3e3e0);
}

.sf-co--sections :deep(.sf-co__option) {
  border-radius: var(--sf-corner, 8px);
}

.sf-co--sections :deep(.sf-co__card) {
  border-radius: var(--sf-corner, 8px);
  background: var(--sf-surface, #f7f7f5);
}

.sf-co--sections :deep(.sf-co__testcards button) {
  border-radius: var(--sf-corner, 4px);
  background: var(--sf-bg, #ffffff);
}

/* Each option's lead tile takes the theme's corners; a card option's (and Maropay's) also
   wears the theme's colours, not the app's slate and blue. Brand tiles keep their colours. */
.sf-co--sections :deep(.sf-co__option-head > .maropay-mark) {
  border-radius: var(--sf-corner, 6px);
}

.sf-co--sections :deep(.sf-co__option-head > .maropay-mark--card),
.sf-co--sections :deep(.sf-co__option-head > .maropay-mark--maropay) {
  background: var(--sf-surface, #f7f7f5);
  color: var(--sf-text, #121011);
  box-shadow: inset 0 0 0 1px var(--sf-divider, #e3e3e0);
}

@media (max-width: 900px) {
  .sf-co__layout {
    grid-template-columns: 1fr;
    gap: 32px;
  }

  .sf-co__summary {
    position: static;
    order: -1;
  }

  .sf-co__grid {
    grid-template-columns: 1fr;
  }

  .sf-co__review > div {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .sf-co__review dt {
    grid-column: 1 / -1;
  }
}
</style>
