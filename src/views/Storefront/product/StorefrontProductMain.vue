<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { priceNameOf, retailPriceFor } from '@/b2b/pricing'
import { parseDecimal, toDecimal, zero } from '@/maropay/money'
import { useCommerceStore } from '@/stores/useCommerce'
import type { Product, ProductVariant } from '@/stores/useCommerce'
import { useStorefrontCartStore } from '@/stores/useStorefrontCart'
import { useStorefrontWishlistStore } from '@/stores/useStorefrontWishlist'
import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import { audienceOf } from '@/storefront/audience'
import { isAvailable } from '@/storefront/catalog'
import { priceForQty } from '@/storefront/cart'
import { fitDetail, lineVehicle, variantFitState } from '@/storefront/fitment'
import { soldOutText, stockLine } from '@/storefront/listing'
import { claimBadgesFor, kitPartLabel, kitSaving, reviewDateLabel } from '@/storefront/productContent'
import { everyText, galleryFor, partNumberOf, priceFor, productRows, selectionFromQuery, withSelectionQuery } from '@/storefront/productPage'
import type { RowPlan } from '@/storefront/productPage'
import { purchaseOptionsOf } from '@/storefront/themeSections'
import type { ThemeSection } from '@/storefront/themeSections'
import { cheapestInitialSelection, describeVariant, initialSelection, optionKind, stockNote, variantAvailable } from '@/storefront/variants'
import { heartLabel, toggleAnnouncement } from '@/storefront/wishlist'
import { defaultOptionId, linePlan, purchaseOptions, renewalStep } from '@/subscriptions/plans'
import type { RenewalStep } from '@/subscriptions/plans'
import { manageText } from '@/subscriptions/settings'
import StorefrontAnchor from '../StorefrontAnchor.vue'
import StorefrontClaimBadges from '../StorefrontClaimBadges.vue'
import StorefrontDrawer from '../StorefrontDrawer.vue'
import StorefrontFitBanner from '../StorefrontFitBanner.vue'
import StorefrontPayMark from '../StorefrontPayMark.vue'
import StorefrontPricesHidden from '../StorefrontPricesHidden.vue'
import StorefrontPurchaseOptions from '../StorefrontPurchaseOptions.vue'
import StorefrontRating from '../StorefrontRating.vue'
import StorefrontSizeGuide from '../StorefrontSizeGuide.vue'
import StorefrontVariantPicker from '../StorefrontVariantPicker.vue'
import { chromeSettings, flag } from '../sections/sectionSettings'
import { STOREFRONT } from '../storefrontContext'
import { useQuantityBox } from '../storefrontQuantity'
import StorefrontQuantityPrices from './StorefrontQuantityPrices.vue'
import { plansOfferedTo, rowsAsOffered } from '../storefrontTrade'
import StorefrontProductGallery from './StorefrontProductGallery.vue'
import StorefrontProductPrice from './StorefrontProductPrice.vue'
import StorefrontProductRows from './StorefrontProductRows.vue'

// The product template's `product-detail` section, drawn by the sections drawing:
// the gallery beside the buy box. The buy box is the title and price, the colour
// swatches and size buttons (StorefrontVariantPicker), "Only 2 left in M", the fit
// note, a "Size guide" link that opens the product's chart in a drawer, Add to cart
// and Buy now, then the template's collapsible rows.
//
// The choice is kept in the URL (`?color=sand&size=m`), so a shared link opens the
// same colour and size; `?sizeGuide=1` (the chat's "Open the size guide") opens the
// guide. Add to cart is never disabled: without a size it says "Select a size" under
// the sizes, moves focus there and says it to screen readers. The gallery follows
// the colour; a colour without photos of its own says what is shown instead.
//
// On a desktop the buy box stays in view beside the photos (sticky, under the header
// when the header is sticky; a buy box taller than the window scrolls until its foot
// is in view, then stays). The choices and the buttons are marked `data-sf-clear`, so
// the chat launcher steps aside when it would cover them (StorefrontChat.vue).
//
// On an auto-parts store (Torqline) the buy box also shows the part number, which
// follows the chosen variant, and, with the section's `fitment`, the fit banner under
// the title: whether the part fits the shopper's vehicle (StorefrontFitBanner). Once a
// choice is made the banner speaks for that choice: a 16 in wiper on a truck that
// takes 22 in "Doesn’t fit", with "Your vehicle takes: Driver 22 in, passenger 22 in".
// A choice added to the cart while it fits carries the vehicle on its line ("Fits 2019
// Ford F-150"); one that doesn't carries none. Buy now's line gets it at the checkout.
//
// On a store with a wishlist (Lumos) a heart beside Add to cart saves the product: a toggle
// button (`aria-pressed`) with one name, and what it did is said politely.
//
// On a store that shows prices to approved trade buyers only, everyone else gets the buy
// box without its price, Add to cart, Buy now or payment marks: StorefrontPricesHidden asks
// them to sign in or apply instead (the wishlist heart stays beside it), with "Sold out"
// above it when the choice cannot be bought.
//
// On a store with subscription plans (Vitaheal) a product on a plan shows its purchase
// options under the choices (StorefrontPurchaseOptions), laid out as the section's
// purchase options block says. A plan's price follows the chosen variant (the lowest
// price until one is chosen). With a plan chosen the button reads "Add subscription to
// cart", the line carries the plan ("Added to your cart · Bag · 3-month supply"), and
// Buy now is hidden: the checkout's consent to a subscription is in its form. A plan that
// renews the product as another (a starter kit, then refills) says what later deliveries
// send and cost, and the line keeps it. A product sold only on a plan (the kit) has no
// one-time option, and says so in place of the button when no plan is offered (to an
// approved trade buyer, plansOfferedTo).
//
// Health and supplements (data-led, so a product without the data looks as before):
// stars and claim badges under the title, a kit's parts and what it saves, the store's
// disclaimer under a supplement's label rows, and three reviews under the product.
//
// Section settings: galleryLayout ('Stacked' | 'Thumbnails'), imageRatio ('Portrait' |
// 'Square' | 'Landscape'), sizeGuide (true unless false), fitment, preselectVariant (open
// on the lowest-priced choice; a choice in the URL still wins), quantity (a quantity
// stepper beside Add to cart) and stockLine ("In stock, ready to ship" under the price),
// each false unless true. stickyBar: once Add to cart has scrolled out of view, a bar
// at the foot of the window keeps the product, the choice, the price and the same
// button (it adds the same choice and plan, or asks for a missing choice, as the buy
// box does); it goes while the buy box's button is in view, and lifts the chat
// launcher above itself (--sf-bottom-bar).
//
// Reviews: the three under the product, unless the page shows them in a section of its
// own (`reviewsElsewhere`: a testimonials section that reads the product); the stars
// under the title stay either way.

const props = defineProps<{
  product: Product
  /** The template's product-detail section: its settings and `collapsible-row` blocks. */
  section: ThemeSection
  /** The page shows the product's reviews in a section of its own, so they are not repeated under the photos. */
  reviewsElsewhere?: boolean
}>()

const route = useRoute()
const router = useRouter()
const storefront = inject(STOREFRONT)!
const cart = useStorefrontCartStore()

const channelId = computed(() => storefront.channel.value.id)
/** False on a store that shows prices to approved trade buyers only, for everyone else. */
const pricesShown = computed(() => storefront.trade.pricesShown.value)
/** The store's plans that offer this product to this shopper: none on a product sold once only, nor to an approved trade buyer. */
const subscriptions = useSubscriptionsStore()
const offered = computed(() => plansOfferedTo(channelId.value, props.product.id))
const options = computed(() => props.product.detail?.options ?? [])
const settings = computed(() => props.section.settings)
const galleryLayout = computed(() => (settings.value.galleryLayout === 'Stacked' ? 'Stacked' : 'Thumbnails'))
const imageRatio = computed(() => {
  const ratio = settings.value.imageRatio
  return ratio === 'Portrait' || ratio === 'Landscape' ? ratio : 'Square'
})

// ── The choice ───────────────────────────────────────────────────────────────
// With the section's `preselectVariant` the page opens on the lowest-priced choice; a choice in the URL still wins.
const openingQuery = selectionFromQuery(route.query)
const selection = ref<Record<string, string>>(settings.value.preselectVariant === true
  ? cheapestInitialSelection(props.product, openingQuery)
  : initialSelection(props.product, openingQuery))
const variant = ref<ProductVariant>()
const picker = ref<{ validate: () => boolean; focus: (optionName?: string) => Promise<void> } | null>(null)

const sizeOption = computed(() => options.value.find((option) => optionKind(option) === 'size'))
/** The option the stock notes talk about: the size, else the last option. */
const noteOption = computed(() => sizeOption.value ?? options.value[options.value.length - 1])
const chosenSize = computed(() => (sizeOption.value ? selection.value[sizeOption.value.name] : undefined))

// Every change of choice goes in the URL (replacing, not adding to, the history).
watch(selection, (value) => {
  forgetAdded()
  const query = withSelectionQuery(route.query, options.value, value)
  const same = (a: object, b: object) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort())
  if (!same(query, route.query)) void router.replace({ query })
})

// ── What it costs, what is shown ─────────────────────────────────────────────
const currency = computed(() => storefront.currency.value)
const asMoney = (decimal: string) => parseDecimal(decimal, currency.value) ?? zero(currency.value)
const price = computed(() => priceFor(props.product, variant.value))
/** The store's usual price, when the product comes at an approved trade buyer's price (storefrontProducts). */
const usualPrice = computed(() => retailPriceFor(props.product, price.value.price))
const offer = computed(() => storefront.offerFor(asMoney(price.value.price)))
const gallery = computed(() => galleryFor(props.product, selection.value))
/** Who the piece is for, so a size chart shared by women's and men's pieces shows its own columns. */
const audience = computed(() => audienceOf(props.product.collections, props.product.detail?.subtitle))
const subtitle = computed(() => props.product.detail?.subtitle?.trim() ?? '')
const fitNote = computed(() => props.product.detail?.fitNote?.trim() ?? '')

/** The product's size chart, when the template shows a size guide and the product links one. */
const chart = computed(() => (settings.value.sizeGuide === false ? undefined : storefront.sizeChartFor(props.product)))
/** A row set to show only on products sold on a plan ("How subscriptions work") is left off one no plan offers. */
const rows = computed(() => rowsAsOffered(channelId.value, props.product.id, productRows(props.section.blocks, props.product, { sizeGuide: !!chart.value, vehicle: storefront.vehicle.value, hasPlans: offered.value.length > 0, badges: storefront.chrome.value.claimBadges })))
/** The rows drawn rich (the section's `rowStyle`): an icon and a summary on each, steps, chips, plan cards and the product's photo inside. */
const richRows = computed(() => settings.value.rowStyle === 'Rich')
/** The photo beside How to use: the product's second, its scene rather than its pack. */
const rowPhoto = computed(() => gallery.value.images[1] ?? gallery.value.images[0] ?? '')

// ── Health and supplements: stars, claim badges, a kit's parts, the disclaimer, reviews ──
// Data-led: a product without the data looks as before. Stars and reviews follow the
// section's "Show reviews" setting.
const disclaimer = computed(() => storefront.chrome.value.disclaimer?.trim() ?? '')
const hasLabelRows = computed(() => rows.value.some((row) => row.supplementFacts || ['ingredients', 'directions', 'warnings'].includes(row.source)))
const badges = computed(() => claimBadgesFor(storefront.chrome.value.claimBadges, props.product.detail?.claimBadges))
const showReviews = computed(() => settings.value.showReviews !== false)
const rating = computed(() => (showReviews.value ? props.product.rating : undefined))
/** One row of reviews, newest first as seeded. */
const reviews = computed(() => (showReviews.value && !props.reviewsElsewhere ? (props.product.reviews ?? []).slice(0, 3) : []))
/** A kit's parts (Product.components), and what it saves against buying them one by one, at the usual price. */
const kitParts = computed(() => props.product.components ?? [])
const kitSave = computed(() => kitSaving(kitParts.value, asMoney(usualPrice.value ?? price.value.price)))

// ── A part: its number and its fit ───────────────────────────────────────────
const sellsParts = computed(() => storefront.sellsParts.value)
const showFit = computed(() => sellsParts.value && settings.value.fitment === true)
/** How the part, or the choice once one is made, stands against the shopper's vehicle. */
const fit = computed(() => variantFitState(props.product, chosenVariant.value, storefront.vehicle.value))
/** What the rows that fit say: under "Fits", or, when the part fits but this choice doesn't, what the vehicle takes. */
const fitRows = computed(() => {
  const detail = fitDetail(props.product, storefront.vehicle.value)
  if (fit.value === 'fits') return detail
  return fit.value === 'no-fit' && detail ? `Your vehicle takes: ${detail}` : ''
})
const partNumber = computed(() => (sellsParts.value ? partNumberOf(props.product, chosenVariant.value) : ''))
/** While a choice that changes the part number is still open: "Choose a position to see its part number." */
const partNumberHint = computed(() => {
  if (!sellsParts.value || partNumber.value) return ''
  const open = options.value.find((option) => selection.value[option.name] === undefined)
  return open ? `Choose a ${open.name.toLowerCase()} to see its part number.` : ''
})

const soldOut = computed(() => {
  if (!options.value.length) return !isAvailable(props.product)
  return variant.value ? !variantAvailable(variant.value) : !(props.product.detail?.variantsList ?? []).some(variantAvailable)
})

/** What could be bought when the page opened: only a choice that sold out since then "just sold out" (as the picker says it). */
const availableAtStart = new Set((props.product.detail?.variantsList ?? []).filter(variantAvailable).map((v) => v.id))
const productAvailableAtStart = isAvailable(props.product)

// ── Size guide ───────────────────────────────────────────────────────────────
const guideOpen = ref(route.query.sizeGuide === '1' && !!chart.value)
watch(() => route.query.sizeGuide, (value) => {
  if (value === '1' && chart.value) guideOpen.value = true
})

/** A guide opened by `?sizeGuide=1` takes the word out of the URL when it closes, so a reload does not open it again. */
function onGuideClosed(): void {
  if (route.query.sizeGuide === undefined) return
  const { sizeGuide: _closed, ...rest } = route.query
  void router.replace({ query: rest })
}

/** With the section's `stockLine`: "In stock, ready to ship", "Only 2 left" or "Sold out", for the choice once one is made. */
const stock = computed((): { level: 'in' | 'low' | 'out'; text: string } => {
  if (soldOut.value) return { level: 'out', text: 'Sold out' }
  const whole = stockLine(props.product)
  const low = chosenVariant.value ? stockNote(chosenVariant.value) : whole.level === 'low' ? whole.text : null
  return low ? { level: 'low', text: low } : { level: 'in', text: 'In stock, ready to ship' }
})

// ── How to buy it: once, or on a plan ───────────────────────────────────────
// A product on no plan has only "once", and then no options are shown. The block's
// settings are the drawn section's own; without the block, cards as every store had.
const variantPrice = (id: number) => {
  const found = props.product.detail?.variantsList.find((v) => v.id === id)
  return found ? parseDecimal(found.price, currency.value) : null
}
const purchase = computed(() => purchaseOptions(asMoney(price.value.price), offered.value, variantPrice, props.product.purchaseOption))
/**
 * Sold only on a plan, with no plan to offer: to an approved trade buyer, who buys
 * once (plansOfferedTo), or while no active plan sells it. It cannot be bought, and
 * the page says why in place of the buy button.
 */
const planOnly = computed(() => props.product.purchaseOption === 'subscription' && !purchase.value.some((o) => o.plan))
const planOnlyText = computed(() => (storefront.trade.buyer.value
  ? 'is sold on a subscription only, so it can’t be bought with a business account.'
  : 'is sold on a subscription only, and no subscription is available for it right now.'))
const commerce = useCommerceStore()
/** The store's products, hidden ones included: what a plan's renewal rule can send. */
const storeProducts = computed(() => commerce.products.filter((p) => p.channelIds?.includes(channelId.value)))
/** What each later delivery sends, by option, for a plan that renews this product as another (a starter kit, then refills). */
const renewals = computed(() => {
  const found: Record<string, RenewalStep> = {}
  for (const o of purchase.value) {
    const step = o.plan ? renewalStep(o.plan, props.product.id, storeProducts.value, currency.value) : undefined
    if (step) found[o.id] = step
  }
  return found
})
const buyBox = computed(() => purchaseOptionsOf(props.section))
/** The plans offered on this product, as the rich subscription row's cards show them. */
const rowPlans = computed<RowPlan[]>(() => purchase.value.filter((o) => o.plan).map((o) => ({
  id: o.id,
  name: o.name,
  save: o.plan!.discountPct,
  price: storefront.formatMoney(o.price),
  every: everyText(o.plan!.intervalCount, o.plan!.intervalUnit),
  freeShipping: o.plan!.freeShipping,
})))
const purchaseStyle = computed(() => (({ 'Radio buttons': 'radios', Dropdown: 'dropdown' } as const)[buyBox.value?.style as 'Radio buttons' | 'Dropdown'] ?? 'cards'))
const firstOptionId = () => defaultOptionId(purchase.value, buyBox.value?.subscriptionFirst)
const optionId = ref(firstOptionId())
const option = computed(() => purchase.value.find((o) => o.id === optionId.value) ?? null)
/** The plan chosen, or null to buy once. */
const plan = computed(() => option.value?.plan ?? null)
// The chosen plan can go while the page is open (the merchant pauses it): fall back to the default.
watch(() => purchase.value.map((o) => o.id).join(), () => {
  if (!option.value) optionId.value = firstOptionId()
})
watch(optionId, forgetAdded)

// ── Buying ───────────────────────────────────────────────────────────────────
const added = ref<{ line: string } | null>(null)
const justAdded = ref(false)
let addedTimer: number | undefined
onBeforeUnmount(() => window.clearTimeout(addedTimer))

/** Another choice or purchase option was not added: the button goes back to "Add to cart" and the note under it goes. */
function forgetAdded(): void {
  added.value = null
  justAdded.value = false
  window.clearTimeout(addedTimer)
}

const addLabel = computed(() => {
  if (soldOut.value) return 'Sold out'
  if (justAdded.value) return 'Added to cart'
  return plan.value ? 'Add subscription to cart' : 'Add to cart'
})

/**
 * Whether the choice can be bought. If an option is unchosen, the picker says
 * "Select a size" under it and moves focus there; if the choice is sold out, focus
 * goes back to the sizes. Either way a screen reader hears why.
 */
function ready(): boolean {
  const missing = options.value.find((option) => selection.value[option.name] === undefined)
  if (missing) {
    picker.value?.validate()
    storefront.announce(`Select a ${missing.name.toLowerCase()}`)
    return false
  }
  if (soldOut.value) {
    const option = noteOption.value
    const value = option ? selection.value[option.name] : undefined
    const soldDuringVisit = options.value.length ? !!variant.value && availableAtStart.has(variant.value.id) : productAvailableAtStart
    storefront.announce(option && value
      ? soldOutText(value, option.name, soldDuringVisit)
      : soldDuringVisit ? 'Sorry, this just sold out.' : 'Sorry, this is sold out.')
    if (option) void picker.value?.focus(option.name)
    return false
  }
  return true
}

/** The variant to put on a line: only for a product that has a choice to make. */
const chosenVariant = computed(() => (options.value.length ? variant.value : undefined))

/** How many, with the section's `quantity` (else one). */
const { qty, limit, terms, problem, up, down } = useQuantityBox(() => ({ product: props.product, variant: chosenVariant.value, plan: plan.value }))

/** What one costs at the quantity chosen, where a price list has prices by quantity; else the page's own price. */
const unitPrice = computed(() => (terms.value ? priceForQty({ price: price.value.price, terms: terms.value }, qty.value) : price.value.price))
const wasPrice = computed(() => (terms.value && Number(unitPrice.value) < Number(terms.value.usual) ? terms.value.usual : terms.value ? null : usualPrice.value))
const why = computed(() => problem.value || limit.value)
const quantityField = ref<HTMLInputElement>()
/** A quantity the price list does not sell says what it does sell, and the field takes the focus. */
function countable(): boolean {
  if (!problem.value) return true
  storefront.announce(problem.value)
  quantityField.value?.focus()
  return false
}

function addToCart(): void {
  if (planOnly.value || !ready() || !countable()) return
  const chosen = chosenVariant.value
  // The vehicle goes on the line only while this choice of the part fits it.
  const vehicle = sellsParts.value ? lineVehicle(props.product, chosen, storefront.vehicle.value) : undefined
  // On a plan the line's price is one delivery's, to the cent (585,90 kr), as the classic page adds it,
  // and it keeps what later deliveries send and cost (a starter kit, then refills), worked out now.
  const onPlan = plan.value && option.value ? { plan: linePlan(plan.value, renewals.value[option.value.id]), price: toDecimal(option.value.price) } : {}
  const put = cart.add(channelId.value, props.product, qty.value, { variant: chosen, vehicle, ...onPlan })
  limit.value = put.why
  if (!put.qty) {
    forgetAdded()
    return storefront.announce(put.why)
  }
  // "Bag · 3-month supply".
  const line = [chosen ? describeVariant(chosen, options.value) : '', plan.value ? option.value!.name : ''].filter(Boolean).join(' · ')
  added.value = { line }
  justAdded.value = true
  window.clearTimeout(addedTimer)
  addedTimer = window.setTimeout(() => { justAdded.value = false }, 2000)
  storefront.announce([line ? `Added to your cart · ${line}` : 'Added to your cart', put.why].filter(Boolean).join('. '))
}

// ── The wishlist (a store that has one) ─────────────────────────────────────
const wishlist = useStorefrontWishlistStore()
const saved = computed(() => wishlist.has(channelId.value, props.product.id))
function toggleSaved(): void {
  const now = wishlist.toggle(channelId.value, props.product.id)
  storefront.announce(toggleAnnouncement(props.product.name, now))
}

/**
 * Buys just this choice, without touching the cart. Never on a plan: the checkout's
 * `?buy=` buys once, so the button is hidden while a plan is chosen.
 */
function buyNow(): void {
  if (plan.value || !ready() || !countable()) return
  const chosen = chosenVariant.value
  void router.push({
    path: storefront.link('/checkout'),
    query: { buy: String(props.product.id), qty: String(qty.value), ...(chosen ? { variant: String(chosen.id) } : {}) },
  })
}

// ── The buy box beside the photos (desktop) ──────────────────────────────────
/** Space between the buy box and the top of the window, or the foot of a sticky header. */
const STICKY_GAP = 24
const info = ref<HTMLElement | null>(null)
const infoTop = ref(STICKY_GAP)
/** Under a sticky header: where the photos stay while long rich rows scroll by. */
const galleryTop = ref(STICKY_GAP)
const stickyHeader = computed(() => flag(chromeSettings(storefront.theme.value, 'product', 'header'), 'sticky'))

/** Under a sticky header; a buy box taller than the window sticks by its foot instead. */
function placeInfo(): void {
  const el = info.value
  if (!el) return
  const header = stickyHeader.value ? document.querySelector('header.sfh')?.getBoundingClientRect().height ?? 0 : 0
  const top = Math.round(header) + STICKY_GAP
  galleryTop.value = top
  infoTop.value = Math.min(top, window.innerHeight - el.offsetHeight - STICKY_GAP)
}

let infoObserver: ResizeObserver | undefined
onMounted(() => {
  placeInfo()
  window.addEventListener('resize', placeInfo)
  if (typeof ResizeObserver !== 'undefined' && info.value) {
    infoObserver = new ResizeObserver(placeInfo)
    infoObserver.observe(info.value)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', placeInfo)
  infoObserver?.disconnect()
})
watch(stickyHeader, placeInfo)

// ── The bar at the foot of the window (the section's `stickyBar`) ───────────
/** Add to cart and the buttons beside it, watched: the bar shows once they have scrolled up out of view. */
const actions = ref<HTMLElement | null>(null)
const pastActions = ref(false)
const bar = ref<HTMLElement | null>(null)
const barWanted = computed(() => settings.value.stickyBar === true && pricesShown.value && !planOnly.value)
const barShown = computed(() => barWanted.value && pastActions.value)
/** What the bar says is chosen: "Bag · 3-month supply". */
const barChoice = computed(() => [chosenVariant.value ? describeVariant(chosenVariant.value, options.value) : '', plan.value ? option.value!.name : ''].filter(Boolean).join(' · '))
/** The price one buys at now: a delivery's on a plan, else the choice's. */
const barPrice = computed(() => (plan.value && option.value ? storefront.formatMoney(option.value.price) : storefront.formatMoney(asMoney(unitPrice.value))))
const barImage = computed(() => gallery.value.images[0] ?? '')
/** The button's label on a phone: "Subscribe" for "Add subscription to cart"; the others are short already. */
const barShortLabel = computed(() => (addLabel.value === 'Add subscription to cart' ? 'Subscribe' : addLabel.value === 'Added to cart' ? 'Added' : addLabel.value))

// Measured on scroll (once a frame), not by an IntersectionObserver: a jump past the buttons (a
// link to a section, the browser putting the page back where it was) crosses no edge, so an
// observer would never hear of it.
let measureFrame = 0
function measureActions(): void {
  if (measureFrame) return
  measureFrame = window.requestAnimationFrame(() => {
    measureFrame = 0
    // Past the buttons: above the window's top, not below its foot (the page has not reached them yet).
    const box = actions.value?.getBoundingClientRect()
    pastActions.value = !!box && box.height > 0 && box.bottom < 0
  })
}
onMounted(() => {
  if (!barWanted.value) return
  window.addEventListener('scroll', measureActions, { passive: true })
  window.addEventListener('resize', measureActions)
  measureActions()
})
watch(barWanted, (wanted) => {
  window.removeEventListener('scroll', measureActions)
  window.removeEventListener('resize', measureActions)
  if (!wanted) return
  window.addEventListener('scroll', measureActions, { passive: true })
  window.addEventListener('resize', measureActions)
  measureActions()
})

/** The chat launcher sits above the bar while it shows. */
function setBottomBar(height: number): void {
  if (height) document.documentElement.style.setProperty('--sf-bottom-bar', `${height}px`)
  else document.documentElement.style.removeProperty('--sf-bottom-bar')
}
watch(barShown, async (shown) => {
  if (!shown) return setBottomBar(0)
  await nextTick()
  setBottomBar(bar.value?.offsetHeight ?? 0)
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', measureActions)
  window.removeEventListener('resize', measureActions)
  window.cancelAnimationFrame(measureFrame)
  setBottomBar(0)
})

</script>

<template>
  <div class="sf-pm" :class="{ 'sf-pm--part': sellsParts, 'sf-pm--rich-rows': richRows }">
    <!-- With rich rows the buy box runs long: the photos stay in view beside it (desktop). -->
    <div class="sf-pm__gallery" :style="{ '--sf-pm-gallery-top': `${galleryTop}px` }">
      <StorefrontProductGallery
        :images="gallery.images"
        :name="product.name"
        :color="gallery.color"
        :colors="gallery.colors"
        :note="gallery.shownIn"
        :layout="galleryLayout"
        :ratio="imageRatio"
      />
    </div>

    <div ref="info" class="sf-pm__info" :style="{ '--sf-pm-top': `${infoTop}px` }">
      <div class="sf-pm__head">
        <h1 class="sf-pm__title">{{ product.name }}</h1>
        <p v-if="subtitle" class="sf-pm__subtitle">{{ subtitle }}</p>
        <StorefrontRating v-if="rating" :average="rating.average" :count="rating.count" />
        <StorefrontClaimBadges v-if="badges.length" :badges="badges" :label="`${product.name} badges`" />
        <p v-if="partNumber" class="sf-pm__part">Part # <span class="sf-pm__part-number">{{ partNumber }}</span></p>
        <p v-else-if="partNumberHint" class="sf-pm__part sf-pm__part--hint">{{ partNumberHint }}</p>
      </div>

      <StorefrontFitBanner v-if="showFit" :state="fit" :vehicle="storefront.vehicle.value" :detail="fitRows" />

      <div v-if="pricesShown" class="sf-pm__price">
        <StorefrontProductPrice
          v-if="wasPrice"
          :price="storefront.formatMoney(asMoney(unitPrice))"
          :compare-at="storefront.formatMoney(asMoney(wasPrice))"
          :from="price.from && !terms"
          :trade-name="priceNameOf(product)"
          :note="storefront.trade.exTaxNote(asMoney(unitPrice), storefront.formatMoney)"
          trade
        />
        <StorefrontProductPrice
          v-else
          :price="storefront.formatMoney(asMoney(unitPrice))"
          :compare-at="price.compareAt ? storefront.formatMoney(asMoney(price.compareAt)) : ''"
          :percent-off="price.percentOff"
          :from="price.from"
          :note="storefront.trade.exTaxNote(asMoney(unitPrice), storefront.formatMoney)"
        />
        <p v-if="offer.payIn4.labels.length" class="sf-pm__instalments">
          <span>or 4 interest-free payments of <strong>{{ storefront.formatMoney(offer.payIn4.amount) }}</strong> with</span>
          <template v-for="(label, index) in offer.payIn4.labels" :key="label">
            <span v-if="index" class="sf-pm__muted">or</span>
            <StorefrontPayMark :mark="label" />
          </template>
        </p>
        <p v-if="settings.stockLine === true" class="sf-pm__stock" :class="`sf-pm__stock--${stock.level}`">
          <span class="sf-pm__dot" aria-hidden="true" />
          {{ stock.text }}
        </p>
      </div>

      <section v-if="kitParts.length" class="sf-pm__kit" aria-labelledby="sf-pm-kit">
        <h2 id="sf-pm-kit" class="sf-pm__kit-title">In this kit</h2>
        <ul class="sf-pm__kit-list">
          <li v-for="part in kitParts" :key="part.productId">{{ kitPartLabel(part) }}</li>
        </ul>
        <p v-if="kitSave && pricesShown" class="sf-pm__kit-save">You save {{ storefront.formatMoney(kitSave) }} compared with buying each one on its own.</p>
      </section>

      <StorefrontVariantPicker
        v-if="options.length"
        ref="picker"
        v-model="selection"
        :product="product"
        data-sf-clear
        @variant="variant = $event"
      >
        <template #option-aside="{ kind }">
          <button v-if="kind === 'size' && chart" type="button" class="sf-pm__guide" aria-haspopup="dialog" @click="guideOpen = true">
            <v-icon size="16" aria-hidden="true">ruler</v-icon>
            Size guide
          </button>
        </template>
      </StorefrontVariantPicker>

      <p v-if="fitNote" class="sf-pm__fit">
        <span class="sf-pm__fit-label">Fit</span>
        <span>{{ fitNote }}</span>
      </p>

      <StorefrontPurchaseOptions
        v-if="pricesShown && purchase.some((o) => o.plan)"
        v-model="optionId"
        data-sf-clear
        :options="purchase"
        :renewals="renewals"
        :format-money="storefront.formatMoney"
        :variant="purchaseStyle"
        :policy-text="subscriptions.promiseOn(channelId, buyBox?.policyText ?? '')"
        :terms-href="buyBox?.termsLink"
        :account-href="buyBox ? '/account' : ''"
      />

      <StorefrontQuantityPrices v-if="terms && pricesShown && !soldOut" :terms="terms" :qty="qty" :format-money="storefront.formatMoney" @pick="(from) => { qty = from }" />

      <div ref="actions" class="sf-pm__actions" data-sf-clear>
        <!-- Without Add to cart, the one place this buy box says the choice cannot be bought. -->
        <p v-if="!pricesShown && soldOut" class="sf-pm__soldout">Sold out</p>
        <div class="sf-pm__buy" :class="{ 'sf-pm__buy--qty': (settings.quantity === true || terms) && pricesShown }">
          <div v-if="(settings.quantity === true || terms) && pricesShown" class="sf-qty" role="group" :aria-label="`Quantity of ${product.name}`">
            <button type="button" aria-label="Decrease quantity" :disabled="down === null || soldOut" @click="qty = down ?? qty">
              <v-icon size="16" aria-hidden="true">minus</v-icon>
            </button>
            <input ref="quantityField" v-model.number="qty" type="number" inputmode="numeric" min="1" aria-label="Quantity" :aria-invalid="!!problem" :aria-describedby="why ? 'sf-pm-limit' : undefined" :disabled="soldOut">
            <button type="button" aria-label="Increase quantity" :disabled="up === null || soldOut" @click="qty = up ?? qty">
              <v-icon size="16" aria-hidden="true">plus</v-icon>
            </button>
          </div>
          <StorefrontPricesHidden v-if="!pricesShown" class="sf-pm__hidden" />
          <p v-else-if="planOnly" class="sf-pm__plan-only">
            <v-icon size="18" aria-hidden="true">info</v-icon>
            <span>{{ product.name }} {{ planOnlyText }}</span>
          </p>
          <button
            v-else
            type="button"
            class="sf-button sf-button--block sf-pm__add"
            :class="{ 'is-sold-out': soldOut }"
            :aria-disabled="soldOut ? 'true' : undefined"
            @click="addToCart"
          >
            <v-icon v-if="justAdded && !soldOut" size="18" aria-hidden="true">check</v-icon>
            {{ addLabel }}
          </button>
          <button
            v-if="storefront.wishlist.value"
            type="button"
            class="sf-pm__heart"
            :class="{ 'is-saved': saved }"
            :aria-pressed="saved ? 'true' : 'false'"
            :aria-label="heartLabel(product.name)"
            @click="toggleSaved"
          >
            <v-icon size="20" aria-hidden="true">heart</v-icon>
          </button>
        </div>
        <p v-if="why" id="sf-pm-limit" class="sf-field__error">{{ why }}</p>
        <!-- Buy now buys once: hidden while a plan is chosen, whose consent is in the checkout's form. -->
        <button v-if="!soldOut && !plan && pricesShown" type="button" class="sf-button sf-button--secondary sf-button--block" @click="buyNow">
          Buy now
        </button>
      </div>

      <div v-if="added" class="sf-pm__added">
        <v-icon size="20" aria-hidden="true">circle-check</v-icon>
        <p><strong>Added to your cart</strong><template v-if="added.line"> · {{ added.line }}</template></p>
        <StorefrontAnchor href="/cart-page" class="sf-pm__view-cart">View cart ({{ cart.count(channelId) }})</StorefrontAnchor>
      </div>

      <div v-if="offer.acceptedMarks.length && pricesShown" class="sf-pm__trust">
        <p class="sf-pm__secure">
          <v-icon size="16" aria-hidden="true">lock</v-icon>
          {{ offer.cardsVia === 'maropay' ? 'Secure checkout with Maropay' : 'Secure checkout' }}
        </p>
        <ul class="sf-marks" aria-label="Ways to pay">
          <li v-for="mark in offer.acceptedMarks" :key="mark"><StorefrontPayMark :mark="mark" /></li>
        </ul>
      </div>

      <StorefrontProductRows :rows="rows" :rich="richRows" :photo="rowPhoto" :plans="rowPlans" :manage="manageText(subscriptions.selfServiceFor(channelId))" @size-guide="guideOpen = true" />
      <p v-if="disclaimer && hasLabelRows" class="sf-pm__disclaimer">{{ disclaimer }}</p>
    </div>

    <section v-if="reviews.length" class="sf-pm__reviews" aria-labelledby="sf-pm-reviews">
      <div class="sf-pm__reviews-head">
        <h2 id="sf-pm-reviews" class="sf-section-title">Reviews</h2>
        <StorefrontRating v-if="rating" :average="rating.average" :count="rating.count" />
      </div>
      <ul class="sf-pm__review-list">
        <li v-for="review in reviews" :key="`${review.author} ${review.date}`" class="sf-review">
          <StorefrontRating :average="review.rating" size="sm" />
          <h3 class="sf-review__title">{{ review.title }}</h3>
          <p class="sf-review__text">{{ review.text }}</p>
          <p class="sf-review__by">{{ review.author }} · <time :datetime="review.date">{{ reviewDateLabel(review.date) }}</time></p>
        </li>
      </ul>
    </section>

    <Transition name="sf-pm-bar">
      <div v-if="barShown" ref="bar" class="sf-pm-bar" role="region" :aria-label="`Buy ${product.name}`">
        <!-- The buy box's own button: it adds the same choice and plan, or moves focus to a choice still to make. -->
        <div class="sf-pm-bar__inner">
          <img v-if="barImage" class="sf-pm-bar__image" :src="barImage" alt="">
          <div class="sf-pm-bar__text">
            <p class="sf-pm-bar__name">{{ product.name }}</p>
            <!-- The price first, so a narrow bar keeps it when the choice is cut short. -->
            <p class="sf-pm-bar__meta">
              <span class="sf-pm-bar__price">{{ barPrice }}</span><span v-if="barChoice"> · {{ barChoice }}</span>
            </p>
          </div>
          <button
            type="button"
            class="sf-button sf-pm-bar__add"
            :class="{ 'is-sold-out': soldOut }"
            :aria-disabled="soldOut ? 'true' : undefined"
            @click="addToCart"
          >
            <v-icon v-if="justAdded && !soldOut" size="18" aria-hidden="true">check</v-icon>
            <!-- A phone shows the short label, so the name and price keep their room; it is the button's name there too. -->
            <span class="sf-pm-bar__label">{{ addLabel }}</span>
            <span class="sf-pm-bar__label sf-pm-bar__label--short">{{ barShortLabel }}</span>
          </button>
        </div>
      </div>
    </Transition>

    <StorefrontDrawer v-if="chart" v-model="guideOpen" title="Size guide" :description="product.name" size="lg" @close="onGuideClosed">
      <StorefrontSizeGuide :chart="chart" :size="chosenSize" :fit-note="fitNote" :audience="audience" />
    </StorefrontDrawer>
  </div>
</template>

<style scoped src="../storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. Colours, fonts and
 * corners are the store's theme (--sf-*); targets are at least 44px tall. */
.sf-pm {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: 56px;
  align-items: start;
}

.sf-pm__gallery {
  min-width: 0;
}

.sf-pm__info {
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
  max-width: 480px;
}

.sf-pm__head {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sf-pm__title {
  margin: 0;
  font-family: var(--sf-heading-font, system-ui), Georgia, serif;
  font-size: 40px;
  font-weight: var(--sf-heading-weight, 400);
  line-height: 1.1;
  letter-spacing: -0.01em;
  text-transform: var(--sf-heading-case, none);
}

.sf-pm__subtitle {
  margin: 0;
  color: var(--sf-muted, #66625c);
  font-size: 15px;
  line-height: 22px;
}

.sf-pm__part {
  margin: 0;
  color: var(--sf-muted, #66625c);
  font-size: 14px;
  line-height: 20px;
  font-variant-numeric: tabular-nums;
}

.sf-pm__part-number {
  color: var(--sf-text, #121011);
  font-weight: 600;
  letter-spacing: 0.02em;
}

.sf-pm__price {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: -8px;
}

.sf-pm__instalments {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 14px;
}

.sf-pm__muted {
  color: var(--sf-muted, #66625c);
}

/* "In stock, ready to ship" behind a dot: green in stock, the sale colour when few are left, muted when gone. */
.sf-pm__stock {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: var(--sf-text, #121011);
  font-size: 14px;
  line-height: 20px;
}

.sf-pm__dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #2e7d32;
}

.sf-pm__stock--low {
  font-weight: 600;
}

.sf-pm__stock--low .sf-pm__dot {
  background: var(--sf-badge-sale, #b3261e);
}

.sf-pm__stock--out {
  color: var(--sf-muted, #66625c);
}

.sf-pm__stock--out .sf-pm__dot {
  background: currentColor;
}

/* Beside the Size legend: underlined, 24px tall, 44px of hit area. */
.sf-pm__guide {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 24px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-size: 14px;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.sf-pm__guide::after {
  content: '';
  position: absolute;
  inset: -10px -6px;
}

.sf-pm__guide:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-pm__fit {
  display: flex;
  gap: 10px;
  margin: -6px 0 0;
  font-size: 14px;
  line-height: 22px;
}

.sf-pm__fit-label {
  flex: none;
  font-weight: 600;
}

.sf-pm__actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sf-pm__add.is-sold-out {
  opacity: 0.5;
  cursor: not-allowed;
}

.sf-pm__soldout {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

/* Add to cart, with the wishlist heart beside it on a store that has one. */
.sf-pm__buy {
  display: flex;
  gap: 10px;
}

.sf-pm__buy .sf-pm__add,
.sf-pm__buy .sf-pm__hidden {
  flex: 1 1 auto;
  min-width: 0;
}

/* The quantity stepper (storefront-controls.css) keeps its width before Add to cart. Where the
   button would be narrower than "Add subscription to cart" in capitals, it goes under the stepper
   (a phone, a narrow desktop column), whatever it says, so choosing a plan never moves it. */
.sf-pm__buy .sf-qty {
  flex: none;
}

.sf-pm__buy--qty {
  flex-wrap: wrap;
}

.sf-pm__buy--qty .sf-pm__add {
  flex: 1 1 0;
  min-width: min(100%, 280px);
}

/* A round button the height of Add to cart, on the card colour; saved, the heart is filled in the accent. */
.sf-pm__heart {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: var(--sf-control-height, 50px);
  height: var(--sf-control-height, 50px);
  padding: 0;
  border: 1px solid var(--sf-input-border, var(--sf-divider, #c9c9c9));
  border-radius: 50%;
  background: var(--sf-card, var(--sf-bg, #ffffff));
  color: var(--sf-text, #121011);
  cursor: pointer;
  transition: background-color 200ms ease, color 200ms ease, border-color 200ms ease;
}

.sf-pm__heart:hover {
  border-color: var(--sf-button-bg, var(--sf-accent, #121011));
  background: var(--sf-button-bg, var(--sf-accent, #121011));
  color: var(--sf-button-ink, #ffffff);
}

.sf-pm__heart.is-saved {
  color: var(--sf-accent, #121011);
}

.sf-pm__heart.is-saved :deep(svg) {
  fill: currentColor;
}

.sf-pm__heart.is-saved:hover {
  border-color: var(--sf-input-border, var(--sf-divider, #c9c9c9));
  background: var(--sf-card, var(--sf-bg, #ffffff));
  color: var(--sf-badge-sale, #b3261e);
}

.sf-pm__heart:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .sf-pm__heart {
    transition: none;
  }
}

.sf-pm__added {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  margin-top: -12px;
  padding: 12px 16px;
  border-radius: var(--sf-radius, 4px);
  background: var(--sf-surface, color-mix(in srgb, var(--sf-text, #121011) 6%, var(--sf-bg, #ffffff)));
  color: var(--sf-text, #121011);
  font-size: 14px;
  line-height: 20px;
}

.sf-pm__added p {
  margin: 0;
}

.sf-pm__added strong {
  font-weight: 600;
}

.sf-pm__view-cart {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-weight: 600;
  text-decoration: underline !important;
  text-underline-offset: 3px;
  white-space: nowrap;
}

.sf-pm__view-cart:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-pm__trust {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
}

.sf-pm__secure {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 13px;
  font-weight: 500;
}

/* Desktop: the buy box stays beside the photos as they scroll by. */
@media (min-width: 901px) {
  .sf-pm__info {
    position: sticky;
    top: var(--sf-pm-top, 24px);
  }

  .sf-pm--rich-rows .sf-pm__gallery {
    position: sticky;
    top: var(--sf-pm-gallery-top, 24px);
  }
}

@media (max-width: 1100px) {
  .sf-pm {
    gap: 40px;
  }
}

@media (max-width: 900px) {
  .sf-pm {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }

  .sf-pm__info {
    max-width: none;
    gap: 20px;
  }

  .sf-pm__title {
    font-size: 30px;
  }

  .sf-pm__added {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .sf-pm__view-cart {
    grid-column: 2;
    min-height: 32px;
  }
}
/* Health and supplements: a kit's parts, a product sold only on a plan, the disclaimer, reviews. */
.sf-pm__kit {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  border-radius: 8px;
  background: var(--sf-surface, color-mix(in srgb, var(--sf-text, #121011) 4%, var(--sf-bg, #ffffff)));
  color: var(--sf-text, #121011);
  font-size: 14px;
}

.sf-pm__kit-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
}

.sf-pm__kit-list {
  margin: 0;
  padding-left: 20px;
}

.sf-pm__kit-save {
  margin: 0;
  font-weight: 600;
}

.sf-pm__plan-only {
  display: flex;
  flex: 1;
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  font-size: 14px;
}

.sf-pm__disclaimer {
  margin: 16px 0 0;
  color: var(--sf-muted, #5f5f5f);
  font-size: 12px;
  line-height: 18px;
}

.sf-pm__reviews {
  grid-column: 1 / -1;
  margin-top: 16px;
}

.sf-pm__reviews-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 16px;
  margin-bottom: 24px;
}

.sf-pm__reviews-head .sf-section-title {
  margin: 0;
}

.sf-pm__review-list {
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

@media (max-width: 900px) {
  .sf-pm__review-list {
    grid-template-columns: 1fr;
    gap: 16px;
  }
}

/* ── The bar at the foot of the window ───────────────────────────────────── */
.sf-pm-bar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 25;
  border-top: 1px solid var(--sf-divider, #e5e5e5);
  background: var(--sf-bg, #ffffff);
  color: var(--sf-text, #121011);
  box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.06);
}

.sf-pm-bar__inner {
  display: flex;
  align-items: center;
  gap: 16px;
  box-sizing: border-box;
  max-width: var(--sf-measure, 1200px);
  margin: 0 auto;
  padding: 12px var(--sf-gutter, 24px) calc(12px + env(safe-area-inset-bottom, 0px));
}

.sf-pm-bar__image {
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  border-radius: var(--sf-card-radius, 8px);
  background: var(--sf-surface, #f4f4f4);
  object-fit: cover;
}

.sf-pm-bar__text {
  flex: 1;
  min-width: 0;
}

.sf-pm-bar__name {
  margin: 0;
  overflow: hidden;
  font-size: 16px;
  font-weight: 600;
  line-height: 22px;
  text-overflow: ellipsis;
  text-transform: var(--sf-heading-case, none);
  white-space: nowrap;
}

.sf-pm-bar__meta {
  margin: 0;
  overflow: hidden;
  color: var(--sf-muted, #66625c);
  font-size: 14px;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sf-pm-bar__price {
  color: var(--sf-text, #121011);
  font-weight: 600;
}

.sf-pm-bar__add {
  flex-shrink: 0;
  min-width: 200px;
}

.sf-pm-bar__label--short {
  display: none;
}

.sf-pm-bar-enter-active,
.sf-pm-bar-leave-active {
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.sf-pm-bar-enter-from,
.sf-pm-bar-leave-to {
  opacity: 0;
  transform: translateY(100%);
}

@media (max-width: 600px) {
  .sf-pm-bar__inner {
    gap: 12px;
    padding-inline: 16px;
  }

  .sf-pm-bar__image {
    display: none;
  }

  .sf-pm-bar__add {
    min-width: 0;
    padding-inline: 18px;
  }

  .sf-pm-bar__label {
    display: none;
  }

  .sf-pm-bar__label--short {
    display: inline;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sf-pm-bar-enter-active,
  .sf-pm-bar-leave-active {
    transition: none;
  }
}
</style>
