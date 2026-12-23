/**
 * The assistant on a store's own pages: what it understands and what it answers.
 *
 * Scripted rules, not a language model: it recognises a question by its wording
 * and answers from the store's real orders, subscriptions, products and pages,
 * which the chat widget hands in as plain data. Nothing leaves the browser, and
 * the same question always gets the same answer. When it does not understand, it
 * says what it can help with instead of guessing.
 *
 * What it knows about the kind of store (the needs it suggests products for, the
 * questions it answers with care) is the store's assistant profile
 * (assistantProfiles.ts); the rest is the same for every store. A clothing store's
 * profile adds size and fit, fabric and care (clothingAnswers.ts), and where the
 * store sells for the outdoors, rain, warmth, layers, packs, and boot, sock and hat
 * sizes; an auto parts store's adds fit, part numbers and the shopper's vehicle
 * (partsAnswers.ts); a furniture and home store's adds a piece's size against the
 * shopper's space, materials, care, assembly, warranty and delivery (homeAnswers.ts).
 * A product whose page lists supplement facts and directions is also asked what is in
 * it and how to take it (supplementAnswers.ts). A candy wholesaler's adds a product's
 * allergens, ingredients, case pack and shelf life, the minimum order and how to open a
 * business account (candyAnswers.ts).
 *
 * Pure, with relative `.ts` imports only, so `npm run test:chatbot` runs a whole
 * conversation in Node. The builder's preview keeps its own stand-in
 * (previewResponder.ts), which this reuses for knowledge-base answers.
 */

import type { AssistantProfileId, SizeChart } from '../storefront/demoStores/types.ts'
import type { Fitment, Vehicle } from '../storefront/fitment.ts'
import type { ShopperOrderStatus } from '../storefront/orderStatus.ts'
import type { SupplementFacts } from '../storefront/productContent.ts'
import { optionValuesOf, variantAvailable, variantUnits } from '../storefront/variants.ts'
import { dayLabel } from '../subscriptions/contracts.ts'
import type { ContractStatus, FailureReason } from '../subscriptions/contracts.ts'
import { assistantProfile, helpText } from './assistantProfiles.ts'
import type { AssistantNeed, AssistantProfile, RefillKnowledge } from './assistantProfiles.ts'
import {
  CARE, FABRIC, HEIGHT_WEIGHT, SIZE, audienceAsked, careAnswer, fabricAnswer, fibreAvoidance, forAudience,
  measurementsIn, outdoorAnswer, outdoorStore, pieceForMeasurements, priceLimit, productsNamed, sizeAnswer, sizesIn, subjectOf, withoutNames,
} from './clothingAnswers.ts'
import type { ClothingTurn } from './clothingAnswers.ts'
import { MY_DELIVERY, aboutPieceNotOrder, contact, homeAnswer, homeSuggestion } from './homeAnswers.ts'
import type { HomeTurn } from './homeAnswers.ts'
import { partsAnswer, partsCaution, withoutPartWords } from './partsAnswers.ts'
import type { PartsTurn } from './partsAnswers.ts'
import { supplementAnswer } from './supplementAnswers.ts'
import { candyAnswer } from './candyAnswers.ts'
import { bestEntry, hits, keywords } from './previewResponder.ts'
import type { PreviewEntry } from './previewResponder.ts'

export interface AssistantProduct {
  id: number
  name: string
  subtitle: string
  description: string
  collections: string[]
  /** Its page on the store: "/products/linen-overshirt-3015". */
  url?: string
  /** What it costs in the store's currency, as a number (98 for "$98.00"): a shopper may say "under $100". */
  price?: number
  /** Clothing: how it fits ("Regular fit, true to size. Model is 5'9" and wears S."). */
  fitNote?: string
  /** Clothing: what it is made of ("100% extra-fine merino wool"). */
  material?: string
  /** Clothing: how to wash it. */
  care?: string
  /** Clothing: the size chart its size guide shows (`SizeChart.id`). */
  sizeChartId?: string
  /** Auto parts: the store's category for it ("Brakes"), the Category filter's value. */
  category?: string
  /** Auto parts: the vehicles it fits (src/storefront/fitment.ts). */
  fitment?: Fitment
  /** Auto parts: each variant's part number, price and stock. */
  variants?: AssistantVariant[]
  /**
   * Its own facts, as its page's specifications list them: { label: 'Width', value: '84 in' }.
   * A furniture and home store's assistant reads Width, Depth, Height, Seat height, Weight,
   * Materials, Care and Assembly.
   */
  specs?: Array<{ label: string; value: string }>
  /** What the maker covers: "5-year frame warranty". */
  warranty?: string
  /**
   * A product with specifications: the choices it comes in ({ name: 'Fabric', values: ['Oat', 'Slate'] }).
   * `soldOut`: the values none of its variants can be bought in now (not on a part, whose stock is in `variants`).
   */
  options?: Array<{ name: string; values: string[]; soldOut?: string[] }>
  /** A supplement: its facts panel (src/storefront/productContent.ts). */
  supplementFacts?: SupplementFacts
  /** A supplement: the label's other ingredients. */
  ingredients?: string
  /** How to take or use it: "Take two capsules with breakfast and a glass of water." */
  directions?: string
}

/** One variant of a part, as the assistant reads it. */
export interface AssistantVariant {
  /** Its option values as the product page shows them: "Front", "5W-30"; empty for a part without options. */
  label: string
  /** Option name → value ({ Position: 'Front' }), to open its page with it chosen. */
  values: Record<string, string>
  /** The part number: "TQ-BRK-4471". */
  sku: string
  price?: number
  /** Units on hand; null when stock isn't counted or it can be ordered anyway. */
  units: number | null
}

/** The fields the assistant reads from one of the store's products. A commerce `Product` satisfies it. */
export interface StoreProductFields {
  id: number
  name: string
  price: string
  collections: string[]
  sku?: string
  inventory?: number
  detail?: {
    subtitle?: string; description?: string; fitNote?: string; material?: string; care?: string; sizeChartId?: string
    tag?: string
    fitment?: Fitment
    specs?: Array<{ label: string; value: string }>
    warranty?: string
    options?: Array<{ name: string; values: string[] }>
    variantsList?: Array<{ title: string; optionValues?: string[]; sku: string; price: string; manageInventory: boolean; allowBackorder: boolean; stock: Record<string, number> }>
    supplementFacts?: SupplementFacts
    ingredients?: string
    directions?: string
  }
}

/** A product the shopper can buy: any product but a part whose every variant is sold out. */
function canBeBought(product: AssistantProduct): boolean {
  return !product.variants || product.variants.some((v) => v.units === null || v.units > 0)
}

/** A part's category, fitment and variants; only a product with fitment has them, so other stores' products read as before. */
function partFields(product: StoreProductFields): Pick<AssistantProduct, 'category' | 'fitment' | 'variants'> {
  const detail = product.detail!
  const options = detail.options ?? []
  const listed = detail.variantsList ?? []
  const price = (text: string) => {
    const value = Number.parseFloat(text)
    return Number.isFinite(value) ? { price: value } : {}
  }
  const variants: AssistantVariant[] = listed.length
    ? listed.map((variant) => {
      const values = optionValuesOf(variant, options)
      return {
        label: values.join(' / '),
        values: Object.fromEntries(options.map((option, i) => [option.name, values[i] ?? ''])),
        sku: variant.sku,
        ...price(variant.price),
        units: !variant.manageInventory || variant.allowBackorder ? null : variantUnits(variant),
      }
    })
    : [{ label: '', values: {}, sku: product.sku ?? '', ...price(product.price), units: product.inventory ?? null }]
  return { category: detail.tag || product.collections[0] || '', fitment: detail.fitment, variants }
}

/**
 * A product's choices, each with the values none of its variants can be bought in now
 * ("Black" when the black one is sold out). A part's stock is read from its variants
 * instead (partFields), so its choices stay as they are.
 */
function choicesOf(detail: NonNullable<StoreProductFields['detail']>): NonNullable<AssistantProduct['options']> {
  const options = detail.options ?? []
  const listed = detail.fitment ? [] : (detail.variantsList ?? [])
  return options.map((option, i) => {
    const soldOut = option.values.filter((value) => {
      const having = listed.filter((variant) => optionValuesOf(variant, options)[i] === value)
      return having.length > 0 && !having.some(variantAvailable)
    })
    return { name: option.name, values: [...option.values], ...(soldOut.length ? { soldOut } : {}) }
  })
}

/** A store product as the assistant reads it; `url` is its page ("/products/linen-overshirt-3015"). */
export function assistantProduct(product: StoreProductFields, url?: string): AssistantProduct {
  const price = Number.parseFloat(product.price)
  const detail = product.detail
  return {
    id: product.id,
    name: product.name,
    subtitle: detail?.subtitle ?? '',
    description: detail?.description ?? '',
    collections: product.collections,
    ...(url ? { url } : {}),
    ...(Number.isFinite(price) ? { price } : {}),
    ...(detail?.fitNote ? { fitNote: detail.fitNote } : {}),
    ...(detail?.material ? { material: detail.material } : {}),
    ...(detail?.care ? { care: detail.care } : {}),
    ...(detail?.sizeChartId ? { sizeChartId: detail.sizeChartId } : {}),
    ...(detail?.fitment ? partFields(product) : {}),
    // Only a product with specifications or a warranty carries them, and its choices.
    ...(detail?.specs?.length ? { specs: detail.specs } : {}),
    ...(detail?.warranty ? { warranty: detail.warranty } : {}),
    // A supplement with its own label (no specs table) still has its choices, so "Is there a refill?" reads them.
    ...((detail?.specs?.length || detail?.warranty || detail?.supplementFacts) && detail.options?.length ? { options: choicesOf(detail) } : {}),
    // Only a supplement carries what is in it and how to take it.
    ...(detail?.supplementFacts ? { supplementFacts: detail.supplementFacts } : {}),
    ...(detail?.ingredients ? { ingredients: detail.ingredients } : {}),
    ...(detail?.directions ? { directions: detail.directions } : {}),
  }
}

/**
 * A product as the assistant reads it on a store that shows prices to approved trade
 * buyers only, for everyone else: without its price or its variants' prices, so no
 * answer names one (a price limit then leaves it in, as a product without a price).
 */
export function withoutPrice(product: AssistantProduct): AssistantProduct {
  const { price: _price, variants, ...rest } = product
  return variants ? { ...rest, variants: variants.map(({ price: _variantPrice, ...variant }) => variant) } : rest
}

export interface AssistantOrder {
  id: number
  /** "#20007" */
  number: string
  email: string
  /** "YYYY-MM-DD" */
  date: string
  /** Where it stands, as the shopper's account page says it. */
  status: ShopperOrderStatus
  items: Array<{ name: string; qty: number }>
  /** As the store writes it: "585,90 kr". */
  total: string
  /** What has been given back of it, written the same way. Absent: nothing. */
  refunded?: string
}

export interface AssistantSubscription {
  id: string
  number: string
  email: string
  product: string
  /** Its delivery by name, once it sends another product: "delivery of 2 × Clear Focus" (deliveryName). Absent: "<product> delivery". */
  delivery?: string
  plan: string
  status: ContractStatus
  nextChargeOn: string | null
  /** Per delivery, as the store writes it. */
  price: string
  /** The next delivery can be skipped from the chat: the store's self-service settings and cutoff allow it. */
  canSkip: boolean
  /** Whether the shopper can pause it, and move it to another plan, on their account page now, as the same settings and cutoff allow. Absent: they can. */
  canPause?: boolean
  canChangePlan?: boolean
  /** The day the shopper can cancel from, while the plan's minimum orders are not placed yet (cancelOpensOn). Absent or null: any time. */
  cancelOpensOn?: string | null
  /**
   * Why the last renewal was not charged, while the status is 'Payment failed', and the
   * store's words for it ("Clear Focus Refill is out of stock"; failureText). `swapped`: the merchant has changed
   * the product since (swappedSinceFailure). Absent: a declined payment.
   */
  failure?: { reason: FailureReason; says: string; swapped?: boolean }
}

export interface AssistantContext {
  /** The shopper already signed in on the store, if any. */
  email: string | null
  orders: AssistantOrder[]
  subscriptions: AssistantSubscription[]
  products: AssistantProduct[]
  /** The chatbot's knowledge base: enabled, active sources only. An entry may name the page it came from. */
  entries: Array<PreviewEntry & { url?: string }>
  shoppingEnabled: boolean
  trackingEnabled: boolean
  /** An order's number and its email are enough to look it up. False: the shopper confirms the email with a code first. Unset: they are. */
  guestTracking?: boolean
  /** When the store's team is there: "Monday to Friday, 9:00 AM to 5:00 PM" (hoursText). */
  hours?: string
  /** A store shown to prospects says so where the mocked code is asked for. */
  demo: boolean
  /** The message of the store's running campaign ("15% off with code WINTER15"), or empty when none runs. */
  promotion?: string
  /** What kind of store it is (`ChatbotConfig.assistantProfile`). Unset: wellness. */
  profile?: AssistantProfileId
  /** The store's size charts (Products › Size charts), for a clothing store's size answers. */
  sizeCharts?: SizeChart[]
  /** The product whose page the shopper is on, so "Which size should I get?" needs no name. */
  currentProductId?: number
  /** How the store writes a day ("Nov 18, 2026"). Unset: "18 Nov 2026". */
  formatDay?: (date: string) => string
  /**
   * Auto parts: the shopper's vehicle on the store, or null while none is chosen.
   * Unset: the store keeps no vehicle, so the assistant never offers to set one.
   */
  vehicle?: Vehicle | null
  /** How the store writes a price (54.99 → "$54.99"). Unset: US dollars. */
  formatPrice?: (amount: number) => string
  /**
   * The store's business accounts, as a candy wholesaler's assistant answers about them: the
   * least a trade order must come to, as the store writes it ("$500.00"; null: no minimum),
   * whether it takes applications, whether the shopper is an approved trade buyer, and
   * whether they see the store's prices. Unset: the store says nothing about business accounts.
   */
  trade?: { minOrder: string | null; applying: boolean; approved: boolean; pricesShown: boolean }
}

/** A question waiting for the shopper to say who they are. */
export interface AssistantPending {
  step: 'email' | 'code'
  /** The question to answer once they have. */
  question: string
  email?: string
  /** An order number with its email is enough; anything else needs the code too. */
  needsCode: boolean
}

export interface AssistantState {
  pending: AssistantPending | null
  /** Who the shopper confirmed they are, in this chat. */
  email: string | null
  /** The order last shown, so "Can I cancel it?" is about that one. */
  order?: { number: string; email: string }
  /** Clothing: the piece the last answer was about, so a follow-up ("between M and L") needs no name. Auto parts: the part. */
  productId?: number
  /** Auto parts: a vehicle the assistant offered to set for the store; the shopper's "yes" sets it. */
  offer?: Vehicle
  /**
   * Auto parts: a question waiting for the shopper's vehicle; the vehicle they name next answers it.
   * Outdoor clothing: a question waiting for whom it is for; "women's" next answers it.
   */
  asked?: string
  /** Auto parts: the vehicle the last answer was about, when it isn't the store's, and whether it is the shopper's own. */
  named?: { vehicle: Vehicle; theirs: boolean }
}

export const NEW_CONVERSATION: AssistantState = { pending: null, email: null }

/**
 * A button an answer offers (auto parts): set the vehicle it names for the store,
 * or open the store's vehicle selector. Nothing happens until the shopper presses it.
 */
export type AssistantAction =
  | { kind: 'set-vehicle'; vehicle: Vehicle; label: string }
  | { kind: 'choose-vehicle'; label: string }

export type AssistantReply =
  /** `topic` names the chat in the admin's Conversations when the answer has no card to say it. */
  | { kind: 'text'; text: string; link?: { label: string; href: string }; topic?: string; action?: AssistantAction }
  | { kind: 'order'; text: string; order: AssistantOrder }
  | { kind: 'subscriptions'; text: string; subscriptions: AssistantSubscription[] }
  /** `notes` (auto parts): a line per product card in place of its subtitle and price, "Front $54.99 · Rear $49.99". */
  | { kind: 'products'; text: string; productIds: number[]; notes?: Record<number, string> }
  | { kind: 'answer'; text: string; source: string; link?: { label: string; href: string } }

export interface AssistantTurn {
  replies: AssistantReply[]
  state: AssistantState
  /** Set on the turn the shopper confirmed their email: the store signs them in. */
  signedIn?: string
  /** Auto parts: set on the turn the shopper asked for it or said yes; the store shows parts for it. */
  vehicle?: Vehicle
  /** Offer the quick prompts again: the assistant did not have a specific answer. */
  offerPrompts: boolean
}

const CONTACT = { label: 'Contact us', href: '/page/contact' }
const ACCOUNT = { label: 'Manage subscription', href: '/account' }

/** Where to write to the store. A home store says where its own knowledge does (its contact page may be the FAQ). */
function contactFor(ctx: AssistantContext): { label: string; href: string } {
  return assistantProfile(ctx.profile).home ? contact(ctx) : CONTACT
}

// ── What a message is about ──────────────────────────────────────────────────

const SUBSCRIPTION = /\b(subscription|subscrib\w*|next (delivery|charge|order|shipment|box)|renew\w*|skip\w*|paus\w*|resum\w*|my plan|change (my )?plan)\b/
const ORDER = /\b(orders?|track\w*|parcel|package|shipment|shipped|dispatch\w*|delivery status|where('s| is) my|has it (shipped|arrived))\b/
const ORDER_NUMBER = /#\s?(\d{4,6})\b|\b(?:order|number)\s*(?:no\.?|number)?\s*#?\s?(\d{4,6})\b|^\s*(\d{5,6})\s*$/
const EMAIL = /[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}/i
/** Asking to cancel something, and wording that means the order on screen ("cancel it", "can I still cancel?"), not how cancelling works. */
const CANCEL = /\bcancel\w*\b/
const CANCEL_THAT = /\b(it|this|that|order)\b|\bcancel\w*\W*$/
const HUMAN = /\b(human|agent|real person|someone|speak to|talk to|call (me|you)|support team|customer service)\b/
const GREETING = /^\s*(hi|hello|hey|hej|good (morning|afternoon|evening))\b/
const THANKS = /\b(thanks|thank you|thx|tack|cheers|great,? thanks)\b/
/** A question about how subscriptions work in general, not about the shopper's own: the store's pages answer it. */
const GENERAL = /\b(how (do|does)|what (is|are)|do you (offer|have)|can i (subscribe|cancel|pause|skip)|is there)\b/
/** Words of a question about how the store works: its pages answer it, even when it names a need or a product. */
const POLICY = /\b(guarantee\w*|refund\w*|returns?|return (it|policy)|shipping|ship to|deliver(y|ies) (time|cost)|policy|vat|payment methods?)\b/
const PROMOTION = /\b(discounts?|coupons?|promo(tion)?s?|vouchers?|on sale|sales?|deals?|(special|any|current) offers?)\b/
const SHOPPING = /\b(recommend\w*|suggest\w*|which (product|one)|what (should|can|do) i (take|buy|use|try)|looking for|help me (choose|pick|find)|what do you (sell|have)|best (product|supplement))\b/
/** Every asking phrase of a request, and the words around them that name no need ("Can you suggest something to buy?"). */
const REQUEST = new RegExp(`${SHOPPING.source}|\\b(buy\\w*|purchas\\w*|get|try|order|something|anything|one|would|should|could)\\b`, 'g')
/** Clothing: a question about returning or changing a piece is the store's pages' to answer, even when it says "size". */
const EXCHANGE = /\b(exchange\w*|swap\w*|send (it |them )?back|return\w*|refund\w*)\b/
/** Clothing: the words of a question only about subscriptions, on a store that sells none. */
const PLAN_WORDS = /\b(subscri\w*|renew\w*|skip\w*|paus\w*|resum\w*|plans?)\b/
/** Clothing: asking what is reduced, not for a code. */
const SALE_ITEMS = /\b(on sale|sale (items?|styles?)|what('s| is) (on )?sale|reduced|markdowns?|clearance)\b/

/**
 * The products that fit a need, best first: at most three, and only those close
 * to the best match. The need is matched against each product's own name,
 * subtitle, description and collections, so a product the merchant adds can be
 * suggested too.
 */
export function productsFor(message: string, products: AssistantProduct[], profile?: AssistantProfileId): { label: string | null; productIds: number[] } {
  const text = message.toLowerCase()
  const own = assistantProfile(profile)
  const needs = own.needs.filter((need) => need.says.test(text))
  const tokens = needs.length ? needs.flatMap((need) => need.means) : keywords(own.requestWordsIgnored ? text.replace(REQUEST, ' ') : message)
  if (!tokens.length) return { label: null, productIds: [] }
  return {
    label: needs.length ? needs.map((need) => need.label).join(' and ') : null,
    productIds: rankProducts(tokens, products),
  }
}

/** The products that mention the words, best first: at most three, and only those close to the best. */
function rankProducts(tokens: string[], products: AssistantProduct[]): number[] {
  const scored = products
    .map((product, index) => ({
      id: product.id,
      index,
      score: hits(tokens, product.name) * 3 + hits(tokens, product.subtitle) * 3 + hits(tokens, product.collections.join(' ')) * 2 + hits(tokens, product.description),
    }))
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
  const best = scored[0]?.score ?? 0
  return scored.filter((p) => p.score * 2 >= best).slice(0, 3).map((p) => p.id)
}

// ── Answers ──────────────────────────────────────────────────────────────────

function orderNumberIn(message: string): string | null {
  const match = ORDER_NUMBER.exec(message)
  const digits = match?.[1] ?? match?.[2] ?? match?.[3]
  return digits ? `#${digits}` : null
}

function orderLine(order: AssistantOrder, day: (date: string) => string): string {
  const items = order.items.map((item) => (item.qty > 1 ? `${item.qty} × ${item.name}` : item.name)).join(', ')
  const placed = `Order ${order.number}, placed ${day(order.date)}: ${items}, ${order.total}.`
  const { key, message, tracking } = order.status
  if (key === 'refunded') return `${placed} It has been refunded.`
  const back = order.refunded ? ` ${order.refunded} of it has been refunded.` : ''
  if (key === 'cancelled') return `${placed} It was cancelled, so nothing will be sent.${back}`
  if (key === 'shipped') return `${placed} It has shipped${tracking ? `, tracking number ${tracking.number}` : ''}.${back}`
  if (key === 'preparing') return `${placed} We are packing it and it has not shipped yet. Your account page shows its tracking number once it does.${back}`
  return `${placed} ${message}${back}`
}

/** Whether an order can still be cancelled, by where it stands, and how to ask. The chat cancels nothing itself. */
function cancelReply(order: AssistantOrder, ctx: AssistantContext): AssistantReply {
  const says = (text: string, link = true): AssistantReply => ({ kind: 'text', topic: 'Order cancellation', text: `Order ${order.number} ${text}`, ...(link ? { link: contactFor(ctx) } : {}) })
  const { key } = order.status
  if (key === 'cancelled') return says('is already cancelled, so nothing will be sent.', false)
  if (key === 'refunded') return says('has already been refunded, so there is nothing to cancel.', false)
  if (key === 'shipped' || key === 'delivered') return says(`has already ${key === 'shipped' ? 'shipped' : 'been delivered'}, so it can’t be cancelled. Write to us if you no longer want it.`)
  return says('has not shipped yet, so it can still be cancelled. I can’t cancel it in this chat, so write to us with the order number to ask for it.')
}

function answerOrder(question: string, email: string, ctx: AssistantContext): AssistantReply[] {
  const number = orderNumberIn(question)
  const mine = ctx.orders
    .filter((order) => order.email.toLowerCase() === email)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
  const order = number ? mine.find((o) => o.number === number) : mine[0]
  if (!order) {
    return [{
      kind: 'text',
      text: number
        ? `I can’t find order ${number} for ${email}. Check the number in your confirmation email, or tell me another email if you used one. You can also write to us and we will look into it.`
        : `I can’t find an order for ${email}. If you used another email, tell me that one, or write to us and we will look into it.`,
      link: contactFor(ctx),
    }]
  }
  const more = !number && mine.length > 1 ? ` You have ${mine.length} orders with us; this is the latest.` : ''
  const shown: AssistantReply = { kind: 'order', text: `${orderLine(order, ctx.formatDay ?? dayLabel)}${more}`, order }
  // A cancelled or refunded order's line already says so.
  return CANCEL.test(question.toLowerCase()) && !['cancelled', 'refunded'].includes(order.status.key) ? [shown, cancelReply(order, ctx)] : [shown]
}

const SUBSCRIPTION_ORDER: Record<ContractStatus, number> = { 'Payment failed': 0, Active: 1, Paused: 2, Cancelled: 3 }

const deliveryOf = (s: AssistantSubscription): string => s.delivery ?? `${s.product} delivery`

/**
 * A renewal that was not charged, by its reason: a declined payment the shopper can
 * pay again; a product the store cannot send holds the delivery without a charge,
 * and the shopper may cancel.
 */
function failedLead(s: AssistantSubscription): string {
  if (s.failure?.swapped && s.failure.reason !== 'payment') {
    return `${s.failure.says}, so we changed the product: your next ${deliveryOf(s)} is on hold, and nothing has been charged yet.`
  }
  switch (s.failure?.reason) {
    case 'out_of_stock':
      return `Your ${s.product} delivery is on hold because ${s.failure.says}, so nothing was charged. You can wait for it to come back, or cancel on your account page.`
    case 'product_removed':
      return `Your ${s.product} delivery is on hold because ${s.failure.says}, so nothing was charged. Write to us to choose another product, or cancel on your account page.`
    default:
      return `We couldn’t take the last payment for your ${s.product} subscription, so its delivery is on hold. You can pay again on your account page.`
  }
}

function answerSubscription(question: string, email: string, ctx: AssistantContext): AssistantReply[] {
  const mine = ctx.subscriptions
    .filter((s) => s.email.toLowerCase() === email)
    .sort((a, b) => SUBSCRIPTION_ORDER[a.status] - SUBSCRIPTION_ORDER[b.status])
  const first = mine[0]
  if (!first) {
    const none = assistantProfile(ctx.profile).noSubscription
    return [{ kind: 'text', text: `I can’t find a subscription for ${email}. ${none.text}`, link: none.link }]
  }
  const text = question.toLowerCase()
  const day = ctx.formatDay ?? dayLabel
  let lead: string
  if (first.status === 'Payment failed') lead = failedLead(first)
  else if (first.status === 'Paused') lead = `Your ${first.product} subscription is paused. Nothing is charged or sent until you resume it on your account page.`
  else if (first.status === 'Cancelled') lead = `Your ${first.product} subscription is cancelled, so nothing more is charged.`
  else if (/\bskip\w*/.test(text)) lead = first.canSkip
    ? `Your next ${deliveryOf(first)} is on ${day(first.nextChargeOn!)}. You can skip it right here.`
    // The store does not let shoppers skip, or its cutoff before the charge has passed.
    : `Your next ${deliveryOf(first)} is on ${day(first.nextChargeOn!)}. It can’t be skipped from here or your account page, so write to us if you need to change it.`
  else if (/\b(paus\w*|cancel\w*|change|stop)\b/.test(text)) {
    // Only what the store's settings and cutoff offer the shopper now, as on the account page.
    const offered = [...(first.canPause === false ? [] : ['pause']), ...(first.canChangePlan === false ? [] : ['change plan'])]
    const next = `Your next ${deliveryOf(first)} is on ${day(first.nextChargeOn!)}.`
    if (first.cancelOpensOn) {
      // A plan's minimum orders not placed yet: cancelling opens later.
      const minimum = `once your plan’s minimum orders are placed.`
      lead = offered.length
        ? `${next} You can ${offered.join(' or ')} on your account page now, and cancel there from ${day(first.cancelOpensOn)}, ${minimum}`
        : `${next} You can cancel on your account page from ${day(first.cancelOpensOn)}, ${minimum}`
    } else {
      const all = [...offered, 'cancel']
      lead = `${next} You can ${all.length > 1 ? `${all.slice(0, -1).join(', ')} or ${all[all.length - 1]}` : all[0]} on your account page.`
    }
  } else lead = `Your next ${deliveryOf(first)} is on ${day(first.nextChargeOn!)}, ${first.price} with your ${first.plan}.`
  const more = mine.length > 1 ? ` You have ${mine.length} subscriptions; here they all are.` : ''
  return [{ kind: 'subscriptions', text: `${lead}${more}`, subscriptions: mine }]
}

function answerKnown(question: string, email: string, ctx: AssistantContext): AssistantReply[] {
  return SUBSCRIPTION.test(question.toLowerCase()) && !orderNumberIn(question) && !sellsNoPlans(ctx) ? answerSubscription(question, email, ctx) : answerOrder(question, email, ctx)
}

/** A store whose profile sells no subscriptions, and that lists none: "next delivery" means an order. */
function sellsNoPlans(ctx: AssistantContext): boolean {
  return assistantProfile(ctx.profile).subscriptions === false && !ctx.subscriptions.length
}

// ── Clothing ─────────────────────────────────────────────────────────────────

/** "A coat or jacket for cold days for him under $250. Here’s what I’d pick:" */
function suggestionText(profile: AssistantProfile, needs: AssistantNeed[], count: number, audience: string | null, price: string | null): string {
  const pieces = needs.filter((need) => need.kind === 'piece').map((need) => need.label)
  const occasions = needs.filter((need) => need.kind !== 'piece').map((need) => need.label)
  let head = pieces.length ? pieces.join(' or ') : occasions.length ? 'something' : ''
  if (occasions.length) head += ` for ${occasions.join(' and ')}`
  if (audience) head += ` for ${audience}`
  if (price) head += ` ${price}`
  head = head.trim()
  const lead = count === 1 ? profile.suggestionLead.one : profile.suggestionLead.many
  return head ? `${head[0]!.toUpperCase()}${head.slice(1)}. ${lead}` : lead
}

/**
 * Pieces for what the shopper describes, for whom and under what price: the
 * needs it names, else the words it uses; with only a price or an audience, the
 * store's own order. When the price leaves nothing, the closest pieces above it.
 */
function clothingSuggestion(message: string, ctx: AssistantContext, profile: AssistantProfile, storeNeeds: AssistantNeed[], outdoor: boolean): AssistantReply | null {
  const text = message.toLowerCase()
  const clothing = profile.clothing!
  const audience = audienceAsked(text)
  const price = priceLimit(message)
  const needs = storeNeeds.filter((need) => need.says.test(text))
  const everyone = forAudience(ctx.products, audience, clothing)
  // An outdoor store keeps to the kind of piece asked for ("warm boots" are boots); the occasion ranks them.
  const kinds = outdoor ? needs.filter((need) => need.kind === 'piece').flatMap((need) => need.means) : []
  const ofKind = kinds.length ? everyone.filter((p) => hits(kinds, `${p.name} ${p.subtitle} ${p.collections.join(' ')}`) > 0) : []
  const people = ofKind.length ? ofKind : everyone
  const affordable = price ? people.filter((p) => p.price === undefined || p.price <= price.max) : people
  if (needs.length) {
    // An outdoor store also ranks by the shopper's own words: "trekking poles" are poles, not hiking boots.
    const means = [...needs.flatMap((need) => need.means), ...(outdoor ? keywords(message).filter((t) => !/^\d/.test(t)) : [])]
    const ids = rankProducts(means, affordable)
    if (ids.length) return { kind: 'products', text: suggestionText(profile, needs, ids.length, audience, price?.phrase ?? null), productIds: ids }
    const closest = price ? rankProducts(means, people) : []
    return closest.length ? { kind: 'products', text: `Nothing ${price!.phrase} fits that. These come closest:`, productIds: closest } : null
  }
  // No need named: the words it uses, else the store's own order (for a price or an audience alone).
  const words = keywords(price ? text.replace(price.phrase, ' ') : message).filter((t) => !/^\d/.test(t))
  const ranked = words.length ? rankProducts(words, affordable) : []
  const ids = ranked.length ? ranked : (price || audience) ? affordable.slice(0, 3).map((p) => p.id) : []
  if (ids.length) return { kind: 'products', text: suggestionText(profile, needs, ids.length, audience, price?.phrase ?? null), productIds: ids }
  if (!price || !people.length) return null
  const cheapest = [...people].sort((a, b) => (a.price ?? 0) - (b.price ?? 0)).slice(0, 3).map((p) => p.id)
  return { kind: 'products', text: `Nothing ${price.phrase} right now. These come closest:`, productIds: cheapest }
}

/**
 * A fibre to avoid ("I’m allergic to wool"): whether the piece in question has
 * it, the pieces made without it, and where every fabric is listed. Never advice.
 */
function fibreAnswer(message: string, ctx: AssistantContext, state: AssistantState, profile: AssistantProfile, storeNeeds: AssistantNeed[]): ClothingTurn | null {
  const clothing = profile.clothing!
  const text = message.toLowerCase()
  const avoid = fibreAvoidance(message, ctx, clothing)
  if (!avoid) return null
  // "I have a wool allergy, is this ok?": the fibre is not a piece's name, so the piece is the page's.
  const { product } = subjectOf(text.replace(new RegExp(avoid.fibre.says.source, 'g'), ' '), ctx, state.productId)
  const replies: AssistantReply[] = []
  if (product?.material) {
    replies.push({ kind: 'text', topic: 'Fabric and care', text: `${product.name}: ${product.material.replace(/\.?$/, '.')} ${avoid.contains(product) ? `It has ${avoid.fibre.name} in it.` : `There’s no ${avoid.fibre.name} in it.`}` })
  }
  const pool = forAudience(avoid.without, audienceAsked(text), clothing).filter((p) => p.id !== product?.id)
  const pieces = storeNeeds.filter((need) => need.says.test(text) && need.kind === 'piece')
  const ids = ctx.shoppingEnabled ? rankProducts(pieces.length ? pieces.flatMap((need) => need.means) : avoid.fibre.instead, pool) : []
  if (ids.length) replies.push({ kind: 'products', text: `These are made without any ${avoid.fibre.name}:`, productIds: ids })
  replies.push({ kind: 'text', topic: 'Fabric and care', text: clothing.fabricNote, link: clothing.fabricPage })
  return { replies, ...(product ? { productId: product.id } : {}) }
}

/** A clothing store's answers on care, fabric, and size and fit, about the piece in question; an outdoor store's add weather, layers and gear. */
function clothingAnswer(message: string, ctx: AssistantContext, state: AssistantState, profile: AssistantProfile): ClothingTurn | null {
  const clothing = profile.clothing!
  const outdoor = outdoorStore(ctx, clothing)
  if (outdoor) return outdoorAnswer(message, ctx, state, clothing, outdoor)
  const text = message.toLowerCase()
  const { product, named } = subjectOf(message, ctx, state.productId)
  // The question without the pieces' own names: "the organic cotton tee" is not a question about fabric.
  const asked = withoutNames(text, named)
  if (CARE.test(asked)) {
    const care = careAnswer(message, ctx, clothing, product, named)
    if (care) return care
  }
  if (FABRIC.test(asked)) {
    const fabric = fabricAnswer(clothing, product, named)
    if (fabric) return fabric
  }
  if (SIZE.test(text) || HEIGHT_WEIGHT.test(text) || sizesIn(message).length || measurementsIn(message).length) {
    return sizeAnswer(message, ctx, clothing, pieceForMeasurements(message, ctx, clothing, product), named)
  }
  return null
}

// ── Refills (a wellness store) ───────────────────────────────────────────────

/** A product that comes in a refill: the choice that is it ("Refill bag") and the others ("Can"), or none when the product is itself the refill ("Balance Refill"). */
interface Refill {
  product: AssistantProduct
  choice: string | null
  others: string[]
  soldOut: boolean
}

function refillsIn(products: AssistantProduct[], refills: RefillKnowledge): Refill[] {
  return products.flatMap((product): Refill[] => {
    for (const option of product.options ?? []) {
      const choice = option.values.find((value) => refills.choice.test(value))
      if (choice) return [{ product, choice, others: option.values.filter((v) => v !== choice), soldOut: !!option.soldOut?.includes(choice) }]
    }
    return /\brefill\b/i.test(product.name) ? [{ product, choice: null, others: [], soldOut: false }] : []
  })
}

const article = (word: string) => (/^[aeiou]/i.test(word) ? 'an' : 'a')
const listed = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0] ?? '')

/**
 * Which products come in a refill, read from their own choices: all of them, or
 * whether the ones the shopper names do ("Is there a refill bag for the protein?").
 * The newest come first, as in the store's Newest sort. The sentence names them all,
 * and at most three get a card, as every suggestion does; a "No" gets no cards.
 * Null when the store sells no refills, so its pages answer.
 */
function refillAnswer(message: string, ctx: AssistantContext, refills: RefillKnowledge): AssistantReply | null {
  const all = refillsIn(ctx.products, refills).sort((a, b) => b.product.id - a.product.id)
  if (!all.length) return null
  const cards = (list: Refill[]) => list.slice(0, 3).map((r) => r.product.id)
  const names = (list: AssistantProduct[]) => listed(list.map((p) => p.name))
  const text = message.trim().toLowerCase()
  // "Which products come in a refill?" asks which, not whether.
  const yes = /^(which|what)\b/.test(text) ? '' : 'Yes. '
  // "Do your products come in refills?" asks about them all; otherwise the products it names, read without the refill words.
  // productsNamed keeps only the best-named ("Clear Focus" over "Unwind"), so a product named in full counts too.
  const named = /\b(products|everything|all|any)\b/.test(text) ? [] : [...new Set([
    ...productsNamed(text.replace(new RegExp(refills.says.source, 'g'), ' '), ctx.products),
    ...ctx.products.filter((p) => text.includes(p.name.toLowerCase())),
  ])]
  const every = names(all.map((r) => r.product))
  if (!named.length) return { kind: 'products', text: `${yes}${every} come in a refill. Choose the refill on a product’s page:`, productIds: cards(all) }
  const theirs = all.filter((r) => named.includes(r.product))
  if (!theirs.length) {
    return { kind: 'text', topic: 'Product advice', text: `No, ${names(named)} ${named.length === 1 ? 'doesn’t' : 'don’t'} come in a refill. ${every} do.` }
  }
  const [one] = theirs
  if (theirs.length > 1 || !one) return { kind: 'products', text: `${yes}These come in a refill:`, productIds: cards(theirs) }
  const name = one.product.name
  if (!one.choice) {
    const base = name.replace(/\s*\brefill\b\s*/i, ' ').trim()
    return { kind: 'products', text: base ? `Yes. ${name} is the refill for ${base}:` : `Yes. ${name} is a refill:`, productIds: [one.product.id] }
  }
  const choice = one.choice.toLowerCase()
  if (one.soldOut) return { kind: 'products', text: `${name} comes in ${article(choice)} ${choice}, but it’s sold out right now.`, productIds: [one.product.id] }
  const besides = one.others.length ? ` as well as the ${one.others.map((v) => v.toLowerCase()).join(' or ')}` : ''
  return { kind: 'products', text: `Yes. ${name} comes in ${article(choice)} ${choice}${besides}. Choose ${one.choice} on its page:`, productIds: [one.product.id] }
}

// ── The conversation ─────────────────────────────────────────────────────────

/** What the assistant says to a message, and where the conversation stands after it. */
export function assistantReply(message: string, ctx: AssistantContext, state: AssistantState = NEW_CONVERSATION): AssistantTurn {
  const text = message.trim().toLowerCase()
  const profile = assistantProfile(ctx.profile)
  // Whoever is signed in on the store now wins over an email confirmed earlier in the chat:
  // the shopper may have checked out as someone else since.
  const known = ctx.email?.toLowerCase() ?? state.email
  const turn = (replies: AssistantReply[], next: Partial<AssistantState> = {}, extra: Partial<AssistantTurn> = {}): AssistantTurn =>
    ({ replies, state: { pending: null, email: state.email, ...(state.order ? { order: state.order } : {}), ...next }, offerPrompts: false, ...extra })
  const clothing = profile.clothing
  const home = profile.home
  // A clothing store that sells for the outdoors has its own needs and help (its data says so: clothingAnswers.ts).
  const outdoor = clothing ? outdoorStore(ctx, clothing) : null
  const needs = outdoor?.needs ?? profile.needs
  const help = helpText(outdoor?.help ?? profile.help, { tracking: ctx.trackingEnabled, shopping: ctx.shoppingEnabled })
  /** A clothing answer remembers its piece for the next message, and an outdoor one the question waiting for whom it is for. */
  const worn = (answer: ClothingTurn): AssistantTurn => turn(answer.replies, {
    ...(answer.productId ? { productId: answer.productId } : {}),
    ...(answer.asked ? { asked: answer.asked } : {}),
  })
  /** A home answer remembers its piece, and the question waiting for one. */
  const placed = (answer: HomeTurn): AssistantTurn => turn(answer.replies, {
    ...(answer.productId ? { productId: answer.productId } : {}),
    ...(answer.asked ? { asked: answer.asked } : {}),
  })
  /** A parts answer remembers its part, the vehicle it offered and the question waiting for a vehicle; it may set the vehicle. */
  const fitted = (answer: PartsTurn): AssistantTurn => turn(
    answer.replies,
    {
      ...(answer.productId ? { productId: answer.productId } : {}),
      ...(answer.offer ? { offer: answer.offer } : {}),
      ...(answer.asked ? { asked: answer.asked } : {}),
      ...(answer.named ? { named: answer.named } : {}),
    },
    answer.vehicle ? { vehicle: answer.vehicle } : {},
  )

  /**
   * Answers a question about the shopper's orders or subscriptions for an email. When
   * nothing is found for it the question keeps waiting, so another email answers it, and
   * the shopper is not signed in: the email may be a typing mistake.
   */
  const lookUp = (question: string, email: string, needsCode: boolean, confirmed = false): AssistantTurn => {
    const replies = answerKnown(question, email, ctx)
    const first = replies[0]!
    if (first.kind === 'text') return turn(replies, { pending: { step: 'email', question, needsCode } })
    return turn(
      replies,
      { order: first.kind === 'order' ? { number: first.order.number, email } : undefined, ...(confirmed ? { email } : {}) },
      confirmed ? { signedIn: email } : {},
    )
  }
  const askCode = (question: string, email: string): AssistantTurn => turn([{
    kind: 'text',
    text: `Thanks. I sent a 6-digit code to ${email}. Type it here so I know it’s you.${ctx.demo ? ' This is a demo store, so any 6 digits work.' : ''}`,
  }], { pending: { step: 'code', question, needsCode: true, email } })
  /** The email in a message, and the order number beside it (never read from the email itself). */
  const typed = EMAIL.exec(message)?.[0].toLowerCase()
  const number = orderNumberIn(message.replace(EMAIL, ' '))

  // ── A question is waiting for an email or a code ───────────────────
  // An email typed where the code is asked for replaces the one before it.
  const pending = state.pending
  if (pending && message.includes('@')) {
    if (!typed) return turn([{ kind: 'text', text: 'That doesn’t look like an email address. It should read like name@example.com.' }], { pending })
    // The order's number corrected with the email: "Sorry, #20007 and name@example.com".
    const question = number ? message : pending.question
    const needsCode = number ? ctx.guestTracking === false : pending.needsCode
    return needsCode ? askCode(question, typed) : lookUp(question, typed, false)
  }
  if (pending?.step === 'code' && pending.email && /\d/.test(message)) {
    if (!/^\D*\d{6}\D*$/.test(message)) return turn([{ kind: 'text', text: 'The code has 6 digits. Please type it again.' }], { pending })
    return lookUp(pending.question, pending.email, true, true)
  }
  // Anything else while a question waits is a new question: the old one is dropped.

  // ── "Can I cancel it?", after an order was shown ───────────────────
  const shown = ctx.trackingEnabled && state.order ? ctx.orders.find((o) => o.number === state.order!.number && o.email.toLowerCase() === state.order!.email) : undefined
  if (shown && (!number || number === shown.number) && CANCEL.test(text) && CANCEL_THAT.test(text)
    && !SUBSCRIPTION.test(text) && !PLAN_WORDS.test(text) && !/\bpolicy\b/.test(text)) {
    return turn([cancelReply(shown, ctx)])
  }

  // ── "How much was refunded?", after an order with a refund was shown ──
  if (shown?.refunded && (!number || number === shown.number) && /\brefunded\b|\b(my|the) refund\b/.test(text) && !GENERAL.test(text) && !SUBSCRIPTION.test(text) && !/\bpolicy\b/.test(text)) {
    return turn([{ kind: 'order', text: orderLine(shown, ctx.formatDay ?? dayLabel), order: shown }])
  }

  // ── A fibre to avoid (a clothing store): what everything is made of, never advice ──
  // A skin or health condition named alongside the fibre gets the caution below instead.
  if (clothing && !profile.caution.says.test(text.replace(/\ballerg\w*/g, ' '))) {
    const avoid = fibreAnswer(message, ctx, state, profile, needs)
    if (avoid) return worn(avoid)
  }

  // ── Health questions get a careful answer, never a product ─────────
  if (profile.caution.says.test(text)) return turn([{ kind: 'text', text: profile.caution.text, ...(profile.caution.link ? { link: profile.caution.link } : {}) }])

  // ── Auto parts: work and safety questions get a careful answer too, never a product or a how-to ──
  const careful = profile.parts ? partsCaution(message, profile.parts, ctx.entries) : null
  if (careful) return turn([careful])

  // ── Auto parts: a part number, whether a part fits, the parts for a vehicle, and setting it ──
  // A question about an order, a discount or a person that names no vehicle and asks no fit is left to those answers;
  // so is one about returning a part, which the store's pages answer.
  // With the shopping assistant off, none of it: it is all about the store's products.
  if (profile.parts && ctx.shoppingEnabled && !POLICY.test(text) && !EXCHANGE.test(text)) {
    const elsewhere = ORDER.test(text) || SUBSCRIPTION.test(text) || PROMOTION.test(text) || HUMAN.test(text)
    const answer = partsAnswer(message, ctx, state, profile, elsewhere)
    if (answer) return fitted(answer)
  }

  // ── A candy wholesaler: the minimum order, a business account, a hidden price, and what a product's label says ──
  // Delivery, returns and payment are the store's pages' to answer.
  if (profile.confectionery && !POLICY.test(text)) {
    const answer = candyAnswer(message, ctx, state, profile.confectionery)
    if (answer) return turn(answer.replies, answer.productId ? { productId: answer.productId } : {})
  }

  // ── A store that sells no subscriptions says so, and "next delivery" is an order ──
  const noPlans = sellsNoPlans(ctx)
  const planWords = noPlans && SUBSCRIPTION.test(text) && !orderNumberIn(message)
  if (planWords && PLAN_WORDS.test(text)) return turn([{ kind: 'text', text: profile.noSubscription.text, link: profile.noSubscription.link }])

  // ── Orders and subscriptions need to know who is asking ────────────
  const general = GENERAL.test(text) && !/\b(my|next)\b/.test(text) && !(CANCEL.test(text) && number)
  const aboutSubscription = !general && !noPlans && SUBSCRIPTION.test(text) && !orderNumberIn(message)
  // A home store: "Does the bed come in one package?" is about the bed; "When will my sofa arrive?" is about the order.
  const orderWords = home
    ? (ORDER.test(text) && !aboutPieceNotOrder(message, ctx, home)) || MY_DELIVERY.test(text)
    : ORDER.test(text)
  const aboutOrder = !general && !aboutSubscription && (orderWords || !!orderNumberIn(message) || planWords)
  if (aboutSubscription || aboutOrder) {
    if (!ctx.trackingEnabled) {
      return turn([{ kind: 'text', text: 'I can’t look up orders or subscriptions in this chat. Write to us and the team will check it for you.', link: aboutSubscription ? ACCOUNT : contactFor(ctx) }])
    }
    // An order number with its email is enough, unless the store turned that off; a typed email saves a step.
    const byNumber = aboutOrder && !!number
    const needsCode = !byNumber || ctx.guestTracking === false
    if (byNumber && typed && typed !== known) return needsCode ? askCode(message, typed) : lookUp(message, typed, false)
    if (known) return lookUp(message, known, needsCode)
    return turn([{
      kind: 'text',
      text: byNumber
        ? `I can look up order ${number}. Which email did you order with?`
        : `I can check that. Which email did you ${aboutSubscription ? 'subscribe' : 'order'} with?`,
    }], { pending: { step: 'email', question: message, needsCode } })
  }

  // ── Is there an offer on? The store's running campaign answers ─────
  // A clothing store's return question that says "sale" ("Can I return a sale item?") is the pages' to answer.
  // So is a parts store's ("Can I return a part from the deals?"): returning and exchanging are its pages' to answer.
  const pagesQuestion = (!!clothing || !!profile.parts || !!home) && (POLICY.test(text) || EXCHANGE.test(text))
  if (PROMOTION.test(text) && !pagesQuestion) {
    const offer: AssistantReply = {
      kind: 'text',
      text: ctx.promotion ? `Yes. ${ctx.promotion}. Type the code in your cart or at checkout.` : profile.noPromotion.text,
      link: ctx.promotion ? { label: 'Go to your cart', href: '/cart-page' } : profile.noPromotion.link,
    }
    // "What's on sale?" in a clothing or home store: the reduced pieces, and the code when one runs.
    const reduced = (clothing || home) && SALE_ITEMS.test(text) && ctx.shoppingEnabled
      ? ctx.products.filter((p) => p.collections.some((c) => /^sale$/i.test(c))).slice(0, 3).map((p) => p.id)
      : []
    if (reduced.length) {
      const sale: AssistantReply = { kind: 'products', text: reduced.length === 1 ? 'This is on sale now:' : 'These are on sale now:', productIds: reduced }
      return turn(ctx.promotion ? [sale, { ...offer, text: `There’s also a code running. ${ctx.promotion}. Type it in your cart or at checkout.` }] : [sale])
    }
    return turn([offer])
  }

  if (HUMAN.test(text)) {
    return turn([{ kind: 'text', text: `Of course. Our team answers within one working day.${ctx.hours ? ` We’re here ${ctx.hours}.` : ''} Write to us and say what you need.`, link: contactFor(ctx) }])
  }

  // ── Size and fit, fabric and care (a clothing store) ───────────────
  // A question about returning or changing a piece is the store's pages' to answer.
  if (clothing && !POLICY.test(text) && !EXCHANGE.test(text)) {
    const answer = clothingAnswer(message, ctx, state, profile)
    if (answer) return worn(answer)
  }

  // ── Size and fit, materials and care, assembly, warranty and delivery (a furniture and home store) ──
  // Returning or changing a piece is the store's pages' to answer; a question that also reads as one
  // for the pages ("Is the sofa covered by a guarantee?") is answered here only about a piece or a delivery service.
  if (home && !EXCHANGE.test(text)) {
    const answer = homeAnswer(message, ctx, state, profile, POLICY.test(text))
    if (answer) return placed(answer)
  }

  // ── What is in a supplement and how to take it, from its own label ──
  // Only a product that carries those fields answers; any other question goes on as before.
  if (!POLICY.test(text)) {
    const answer = supplementAnswer(message, ctx, state.productId)
    if (answer) return turn(answer.replies, { productId: answer.productId })
  }

  // ── Refills (a wellness store): which products come in one ─────────
  // Only whether there is one, or which: returning one, subscribing to one, or what one is made of
  // ("Are the refill bags recyclable?") is the store's pages' to answer.
  if (profile.refills && ctx.shoppingEnabled && profile.refills.says.test(text) && profile.refills.asks.test(text) && !POLICY.test(text) && !SUBSCRIPTION.test(text)) {
    const refill = refillAnswer(message, ctx, profile.refills)
    if (refill) return turn([refill])
  }

  // ── A need, or a request for a suggestion ──────────────────────────
  // A parts store's exchange question ("for a longer size") goes to its pages, never to a suggestion.
  const wantsProduct = !POLICY.test(text) && !((profile.parts || home) && pagesQuestion) && (needs.some((need) => need.says.test(text)) || SHOPPING.test(text)
    || (!!clothing && (!!priceLimit(message) || !!audienceAsked(text))))
  if (wantsProduct && ctx.shoppingEnabled && clothing) {
    const suggestion = clothingSuggestion(message, ctx, profile, needs, !!outdoor)
    return turn([suggestion ?? { kind: 'text', text: outdoor?.askNeed ?? profile.askNeed }])
  }
  // A home store also shows the pieces a message names ("Do you have bookshelves?"), and pieces under a price.
  if (home && ctx.shoppingEnabled && !POLICY.test(text) && !pagesQuestion) {
    const suggestion = homeSuggestion(message, ctx, profile, wantsProduct)
    if (suggestion) return turn([suggestion])
    if (wantsProduct) return turn([{ kind: 'text', text: profile.askNeed }])
  }
  if (wantsProduct && ctx.shoppingEnabled) {
    // A parts store hands in its sold-out parts too (their part numbers are looked up); a suggestion is only what can be bought.
    const match = productsFor(message, ctx.products.filter(canBeBought), profile.id)
    if (match.productIds.length) {
      return turn([{
        kind: 'products',
        text: match.label
          ? `For ${match.label}, ${match.productIds.length === 1 ? profile.suggestionLead.one : profile.suggestionLead.many}:`
          : 'These look like the closest match:',
        productIds: match.productIds,
      }])
    }
    return turn([{ kind: 'text', text: profile.askNeed }])
  }

  if (text.split(/\s+/).length <= 4) {
    if (GREETING.test(text)) return turn([{ kind: 'text', text: `Hi! ${help}` }], {}, { offerPrompts: true })
    if (THANKS.test(text)) return turn([{ kind: 'text', text: 'You’re welcome. Is there anything else I can help with?' }])
  }

  // ── The store's own pages ──────────────────────────────────────────
  // A parts store's question is matched without the part and vehicle it names: "Can I return brake pads?" is about returns.
  // An exchange the pages don't name is a return: "Can I exchange my wipers for a longer size?"
  const entry = bestEntry(profile.parts ? withoutPartWords(message, profile) : message, ctx.entries)
    ?? (profile.parts && pagesQuestion ? bestEntry('returns refunds exchange', ctx.entries) : null)
  if (entry) {
    const url = (entry as PreviewEntry & { url?: string }).url
    return turn([{ kind: 'answer', text: entry.text, source: entry.source, ...(url ? { link: { label: `Read: ${entry.title}`, href: url } } : {}) }])
  }

  if (THANKS.test(text)) return turn([{ kind: 'text', text: 'You’re welcome. Is there anything else I can help with?' }])
  return turn([{ kind: 'text', text: `I’m not sure about that one. ${help}` }], {}, { offerPrompts: true })
}
