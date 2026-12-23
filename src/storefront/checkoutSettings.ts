// A store's checkout as the merchant sets it in the checkout builder (Store › Payments ›
// Checkout builder), the prototype of UAT's checkout builder: one step or three, the
// checkout's own colours and fonts, its header and logo, which express and payment
// methods show and in what order, the delivery methods' order and free label, the
// delivery options (signature, PO number, instructions), terms, the order summary, and
// how a signed-in buyer's saved addresses show (MCB-12397).
// A store nobody has set keeps the checkout it always had: every default below is what
// the checkout did before the builder existed. Pure: `npm run test:storefront` runs it.

import { fromDecimal, isZero, zero } from '../maropay/money.ts'
import type { Money } from '../maropay/money.ts'
import { MIN_TEXT_CONTRAST, contrastRatio } from '../utils/brandContrast.ts'

// ── The settings ─────────────────────────────────────────────────────

export type CheckoutLayout = 'one-step' | 'three-step'
export type CheckoutStep = 'customer' | 'delivery' | 'payment'
export type LogoPosition = 'banner' | 'summary' | 'form'
export type LogoAlignment = 'start' | 'center' | 'end'
export type DeliverySort = 'low-to-high' | 'high-to-low' | 'none'
export type DeliveryOption = 'signature' | 'purchase-order' | 'instructions'
export type TermsMode = 'off' | 'required'

export interface ButtonColours {
  fill: string
  border: string
  text: string
}

/** The checkout's own look. An empty value is the store theme's. */
export interface CheckoutLook {
  pageColor: string
  pageImage: string
  summaryColor: string
  summaryImage: string
  headingFont: string
  headingColor: string
  bodyFont: string
  bodyColor: string
  primary: ButtonColours
  secondary: ButtonColours
  linkColor: string
}

/** Methods the store offers, as the checkout shows them: `order` first, and none of `off`. */
export interface MethodList {
  order: string[]
  off: string[]
}

export interface CheckoutSettings {
  layout: CheckoutLayout
  look: CheckoutLook
  header: {
    visible: boolean
    favicon: boolean
    /** The tab's icon on the checkout; empty: the browser's usual one. */
    faviconImage: string
    logo: boolean
    /** Empty: the store's own wordmark. */
    logoImage: string
    logoPosition: LogoPosition
    logoAlignment: LogoAlignment
  }
  express: MethodList & { visible: boolean }
  /** The three steps' progress bar. */
  progress: { visible: boolean }
  customer: {
    confirmEmail: boolean
    newsletter: { visible: boolean; preselect: boolean; label: string }
    company: { visible: boolean; required: boolean }
    /** A signed-in buyer's saved addresses (MCB-12397). */
    savedAddresses: {
      /** From this many, only the chosen address shows, with a search for the rest. */
      searchFrom: number
      /** Recently used addresses listed after the default, before the rest A–Z. */
      recentFirst: boolean
      /** "Save to my address book" starts ticked on a new address. */
      saveNew: boolean
    }
  }
  delivery: { sort: DeliverySort; freeLabel: { visible: boolean; text: string } }
  options: {
    order: DeliveryOption[]
    signature: { visible: boolean; required: boolean }
    purchaseOrder: { visible: boolean }
    instructions: { visible: boolean; required: boolean; help: string }
  }
  payment: MethodList & { terms: TermsMode }
  summary: { lines: boolean; discountCode: boolean }
}

export const CHECKOUT_STEPS: ReadonlyArray<{ id: CheckoutStep; label: string }> = [
  { id: 'customer', label: 'Customer details' },
  { id: 'delivery', label: 'Delivery' },
  { id: 'payment', label: 'Payment' },
]

export const DELIVERY_OPTIONS: readonly DeliveryOption[] = ['signature', 'purchase-order', 'instructions']
/** What "Show a search from" offers. */
export const SEARCH_FROM_CHOICES: readonly number[] = [3, 6, 10, 20]
/** The fonts the app loads (src/styles/global.scss), for the checkout's own. */
export const CHECKOUT_FONTS: readonly string[] = [
  'Inter', 'Figtree', 'DM Sans', 'Barlow', 'Barlow Condensed', 'Space Grotesk', 'Source Serif 4', 'Instrument Serif',
]
export const NEWSLETTER_LABEL = 'Email me news and offers'
export const FREE_LABEL = 'Free'

const NO_COLOURS: ButtonColours = { fill: '', border: '', text: '' }

/** The checkout every store had before the builder: one page, the theme's look, nothing extra asked. */
export const DEFAULT_CHECKOUT: CheckoutSettings = {
  layout: 'one-step',
  look: {
    pageColor: '', pageImage: '', summaryColor: '', summaryImage: '',
    headingFont: '', headingColor: '', bodyFont: '', bodyColor: '',
    primary: { ...NO_COLOURS }, secondary: { ...NO_COLOURS }, linkColor: '',
  },
  header: { visible: true, favicon: true, faviconImage: '', logo: true, logoImage: '', logoPosition: 'banner', logoAlignment: 'start' },
  express: { visible: true, order: [], off: [] },
  progress: { visible: true },
  customer: {
    confirmEmail: false,
    newsletter: { visible: true, preselect: false, label: NEWSLETTER_LABEL },
    company: { visible: false, required: false },
    savedAddresses: { searchFrom: 6, recentFirst: true, saveNew: true },
  },
  delivery: { sort: 'low-to-high', freeLabel: { visible: true, text: FREE_LABEL } },
  options: {
    order: [...DELIVERY_OPTIONS],
    signature: { visible: false, required: false },
    purchaseOrder: { visible: false },
    instructions: { visible: false, required: false, help: '' },
  },
  payment: { terms: 'off', order: [], off: [] },
  summary: { lines: true, discountCode: true },
}

/** A copy to change. */
export function cloneCheckout(settings: CheckoutSettings): CheckoutSettings {
  return JSON.parse(JSON.stringify(settings)) as CheckoutSettings
}

// ── Reading what was kept ────────────────────────────────────────────

const ENUMS: Record<string, readonly string[]> = {
  layout: ['one-step', 'three-step'],
  'header.logoPosition': ['banner', 'summary', 'form'],
  'header.logoAlignment': ['start', 'center', 'end'],
  'delivery.sort': ['low-to-high', 'high-to-low', 'none'],
  'payment.terms': ['off', 'required'],
}
const COLOURS = /(Color|\.fill|\.border|\.text)$/
const IMAGES = /(Image)$/
const FONTS = /Font$/
const HEX = /^#[0-9a-f]{6}$/i

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** A picture the checkout may draw: one uploaded here, or one of the app's own. */
export function isCheckoutImage(value: string): boolean {
  return /^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[a-z0-9+/=]+$/i.test(value) || /^\/[\w\-./]+\.(png|jpe?g|webp|gif|svg)$/i.test(value)
}

/** Whether a value kept for `path` may stand; anything else falls back to the default. */
function fits(path: string, fallback: unknown, value: unknown): boolean {
  if (typeof value !== typeof fallback) return false
  if (path in ENUMS) return ENUMS[path]!.includes(value as string)
  if (typeof value !== 'string') return true
  if (value === '') return true
  if (path.startsWith('look.') && COLOURS.test(path)) return HEX.test(value)
  if (IMAGES.test(path)) return isCheckoutImage(value)
  if (FONTS.test(path)) return CHECKOUT_FONTS.includes(value)
  return value.length <= 200
}

function merge(fallback: Record<string, unknown>, kept: unknown, prefix: string): Record<string, unknown> {
  const from = isRecord(kept) ? kept : {}
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(fallback)) {
    const path = prefix ? `${prefix}.${key}` : key
    const saved = from[key]
    if (isRecord(value)) out[key] = merge(value, saved, path)
    else if (Array.isArray(value)) out[key] = Array.isArray(saved) ? saved.filter((v): v is string => typeof v === 'string') : [...value]
    else out[key] = fits(path, value, saved) ? saved : value
  }
  return out
}

/**
 * The settings kept for a store, made whole: anything missing, of the wrong kind or not
 * one of the choices is the default; the delivery options keep their saved order, each
 * once, with any missing one at the end.
 */
export function readCheckout(kept: unknown): CheckoutSettings {
  const settings = merge(DEFAULT_CHECKOUT as unknown as Record<string, unknown>, kept, '') as unknown as CheckoutSettings
  settings.options.order = inOrder(DELIVERY_OPTIONS, settings.options.order)
  const searchFrom = Math.round(settings.customer.savedAddresses.searchFrom)
  settings.customer.savedAddresses.searchFrom = SEARCH_FROM_CHOICES.includes(searchFrom) ? searchFrom : DEFAULT_CHECKOUT.customer.savedAddresses.searchFrom
  return settings
}

/** What the browser keeps for a store: what shoppers get, and the merchant's changes not published yet. */
export interface KeptCheckout {
  published: CheckoutSettings
  draft: CheckoutSettings
  /** ISO time of the last Publish; null when never published. */
  publishedAt: string | null
}

export function freshCheckout(): KeptCheckout {
  return { published: cloneCheckout(DEFAULT_CHECKOUT), draft: cloneCheckout(DEFAULT_CHECKOUT), publishedAt: null }
}

export function isKeptCheckout(value: unknown): value is KeptCheckout {
  return isRecord(value) && isRecord(value.published) && isRecord(value.draft) && (value.publishedAt === null || typeof value.publishedAt === 'string')
}

/** A kept value made whole, for a store to put in place. */
export function readKeptCheckout(kept: KeptCheckout): KeptCheckout {
  return { published: readCheckout(kept.published), draft: readCheckout(kept.draft), publishedAt: kept.publishedAt }
}

/** The draft differs from what shoppers get. */
export function hasChanges(kept: KeptCheckout): boolean {
  return JSON.stringify(kept.draft) !== JSON.stringify(kept.published)
}

// ── Lists the merchant orders and switches ───────────────────────────

/** `available` in the saved order; any not in it (a method switched on since) after, in their own order. */
export function inOrder<T extends string>(available: readonly T[], saved: readonly string[]): T[] {
  const placed = saved.filter((id, i): id is T => available.includes(id as T) && saved.indexOf(id) === i)
  return [...placed, ...available.filter((id) => !placed.includes(id))]
}

/** The methods a checkout shows: in the merchant's order, without the ones switched off. */
export function shownMethods<M extends { id: string }>(methods: readonly M[], list: MethodList): M[] {
  const order = inOrder(methods.map((m) => m.id), list.order)
  return order.filter((id) => !list.off.includes(id)).map((id) => methods.find((m) => m.id === id)!)
}

/**
 * The express buttons a store's pages show (product page, cart, checkout). None while the
 * merchant hides them, or asks for terms or delivery instructions: express skips the form
 * that asks for them.
 */
export function shownExpress<M extends { id: string }>(methods: readonly M[], settings: CheckoutSettings): M[] {
  const { instructions } = settings.options
  if (!settings.express.visible || settings.payment.terms === 'required' || (instructions.visible && instructions.required)) return []
  return shownMethods(methods, settings.express)
}

/** The whole order after moving `id` one place up (-1) or down (1); unchanged at either end. */
export function moved<T extends string>(available: readonly T[], saved: readonly string[], id: T, by: -1 | 1): T[] {
  const order = inOrder(available, saved)
  const from = order.indexOf(id)
  const to = from + by
  if (from < 0 || to < 0 || to >= order.length) return order
  ;[order[from], order[to]] = [order[to]!, order[from]!]
  return order
}

/** `off` with `id` switched on or off. */
export function switched(off: readonly string[], id: string, on: boolean): string[] {
  return on ? off.filter((o) => o !== id) : off.includes(id) ? [...off] : [...off, id]
}

/** The store has ways to pay, and the merchant switched every one off: shoppers cannot pay by filling in the checkout. */
export function noMethodShows(methods: readonly { id: string }[], list: MethodList): boolean {
  return methods.length > 0 && methods.every((m) => list.off.includes(m.id))
}

// ── Delivery ─────────────────────────────────────────────────────────

export type DeliveryMethodId = 'standard' | 'express' | 'pickup'

export interface DeliveryMethod {
  id: DeliveryMethodId
  name: string
  /** When it arrives, or where to collect it. */
  time: string
  price: Money
}

/** Express delivery's price in the store's currency; a currency not listed pays the US price in its own units. */
const EXPRESS_PRICE: Record<string, string> = { USD: '14.95', CAD: '17.95', AUD: '19.95', NZD: '19.95', GBP: '9.95', EUR: '12.95', SEK: '149' }

/** What a store's checkout offers besides free standard delivery. */
export interface DeliveryOffer {
  /** Paid express delivery: absent on a store whose pages say delivery is free on every order (the demo stores). */
  express: boolean
  /** Click & collect: where the store has a counter. */
  pickup: boolean
  /** How long standard delivery takes, where the store's pages promise another time than STANDARD_TIME. */
  standardTime?: string
}

const STANDARD_TIME = '3–5 business days'

/**
 * The store's delivery methods, in the merchant's order: standard delivery and Click &
 * collect are free, express costs.
 */
export function deliveryMethods(currency: string, offer: DeliveryOffer, sort: DeliverySort): DeliveryMethod[] {
  const methods: DeliveryMethod[] = [
    { id: 'standard', name: 'Standard delivery', time: offer.standardTime ?? STANDARD_TIME, price: zero(currency) },
    ...(offer.express ? [{ id: 'express' as const, name: 'Express delivery', time: '1–2 business days', price: fromDecimal(EXPRESS_PRICE[currency.toUpperCase()] ?? EXPRESS_PRICE.USD!, currency) }] : []),
    ...(offer.pickup ? [{ id: 'pickup' as const, name: 'Click & collect', time: 'Collect from the store', price: zero(currency) }] : []),
  ]
  if (sort === 'none') return methods
  const sign = sort === 'low-to-high' ? 1 : -1
  // Stable: methods at one price keep their own order.
  return methods.map((m, i) => ({ m, i })).sort((a, b) => sign * (a.m.price.amount - b.m.price.amount) || a.i - b.i).map(({ m }) => m)
}

/** A method's price as the checkout writes it: the free label for a free one when it is on, else the amount. */
export function deliveryPriceText(price: Money, freeLabel: CheckoutSettings['delivery']['freeLabel'], format: (m: Money) => string): string {
  return isZero(price) && freeLabel.visible && freeLabel.text.trim() ? freeLabel.text.trim() : format(price)
}

/**
 * What goes on the order for the merchant: the signature choice when the store asks, and the
 * shopper's delivery instructions. Empty when there is nothing to say. An `express` payment
 * skips the question, so it never says the shopper needs no signature.
 */
export function deliveryNote(settings: CheckoutSettings, signature: boolean, instructions: string, express = false): string {
  const lines: string[] = []
  if (settings.options.signature.visible) {
    if (signature) lines.push('Signature required on delivery.')
    else if (!express) lines.push('No signature needed: leave it at the door.')
  }
  const typed = instructions.trim()
  if (settings.options.instructions.visible && typed) lines.push(`Delivery instructions: ${typed}`)
  return lines.join('\n')
}

// ── Three steps ──────────────────────────────────────────────────────

/** A part of the checkout, as the builder's layers name it. */
export type CheckoutPart =
  | 'layout' | 'background' | 'header' | 'express' | 'progress'
  | 'customer' | 'sign-in' | 'email' | 'newsletter' | 'addresses' | 'customer-continue'
  | 'delivery' | 'delivery-list' | 'delivery-continue'
  | 'options' | DeliveryOption
  | 'payment' | 'summary'

/** The step a part shows on in three steps; null for one that shows on every step. */
export function stepOfPart(part: string): CheckoutStep | null {
  if (['express', 'customer', 'sign-in', 'email', 'newsletter', 'addresses', 'customer-continue'].includes(part)) return 'customer'
  if (['delivery', 'delivery-list', 'delivery-continue', 'options', ...DELIVERY_OPTIONS].includes(part)) return 'delivery'
  if (part === 'payment' || part.startsWith('payment:')) return 'payment'
  if (part.startsWith('express:')) return 'customer'
  return null
}

const CUSTOMER_FIELDS = ['email', 'confirmEmail', 'firstName', 'lastName', 'company', 'address1', 'city', 'region', 'postcode', 'shipTo']

/** The step whose fields an error belongs to. */
export function stepOfError(key: string): CheckoutStep {
  if (CUSTOMER_FIELDS.includes(key)) return 'customer'
  if (key === 'instructions') return 'delivery'
  return 'payment'
}

/** The steps a checkout shows: all three, or the one page as the last. */
export function stepsOf(layout: CheckoutLayout): CheckoutStep[] {
  return layout === 'three-step' ? CHECKOUT_STEPS.map((s) => s.id) : ['payment']
}

/** The step after `step`; null on the last. */
export function nextStep(step: CheckoutStep): CheckoutStep | null {
  const at = CHECKOUT_STEPS.findIndex((s) => s.id === step)
  return CHECKOUT_STEPS[at + 1]?.id ?? null
}

// ── The look ─────────────────────────────────────────────────────────

/** "1f4e8c" or "#1f4e8c" as "#1F4E8C"; null for anything else. A short colour is not whole: "#1f4" may be on its way to "#1f4e8c". */
export function wholeColour(text: string): string | null {
  const digits = /^#?([0-9a-f]{6})$/i.exec(text.trim())?.[1]
  return digits ? `#${digits.toUpperCase()}` : null
}

/** What was typed once the merchant is done with it: a whole colour, or a short one written out ("#1a2" is "#11AA22"). */
export function finishedColour(text: string): string | null {
  return wholeColour(text.trim().replace(/^#?([0-9a-f])([0-9a-f])([0-9a-f])$/i, '$1$1$2$2$3$3'))
}

/** `url("…")` for a picture the checkout may draw; empty for anything else. */
export function cssImage(src: string): string {
  return src && isCheckoutImage(src) ? `url("${src.replace(/["\\]/g, '')}")` : ''
}

/**
 * The CSS variables the checkout's look sets, over the theme's: only what the merchant
 * set, so the rest stays the theme's. The storefront reads `--sf-*`; the checkout's own
 * parts read `--sf-co-*`.
 */
export function checkoutLookVars(look: CheckoutLook): Record<string, string> {
  const vars: Record<string, string> = {}
  const set = (name: string, value: string): void => {
    if (value) vars[name] = value
  }
  set('--sf-bg', look.pageColor)
  set('--sf-co-page-image', cssImage(look.pageImage))
  set('--sf-co-summary-bg', look.summaryColor)
  set('--sf-co-summary-image', cssImage(look.summaryImage))
  set('--sf-heading-font', look.headingFont && `"${look.headingFont}"`)
  set('--sf-co-heading-color', look.headingColor)
  set('--sf-body-font', look.bodyFont && `"${look.bodyFont}"`)
  set('--sf-text', look.bodyColor)
  set('--sf-button-bg', look.primary.fill)
  set('--sf-button-border', look.primary.border)
  set('--sf-button-ink', look.primary.text)
  set('--sf-co-secondary-bg', look.secondary.fill)
  set('--sf-co-secondary-border', look.secondary.border)
  set('--sf-co-secondary-ink', look.secondary.text)
  set('--sf-co-link', look.linkColor)
  return vars
}

/** Where the look makes words hard to read, by the field that shows the warning. */
export interface LookWarnings {
  page: string | null
  heading: string | null
  body: string | null
  link: string | null
  primary: string | null
  secondary: string | null
}

/**
 * The look read against what it sits on: a colour the merchant set with the theme's own for
 * every one left empty (`theme`: storefrontThemeVars of the store's theme). A warning goes
 * under a field that was set, so a dark page under the theme's dark text says so at the page
 * colour. The theme's own pairs say nothing.
 */
export function lookWarnings(look: CheckoutLook, theme: Record<string, string>): LookWarnings {
  const vars = { ...theme, ...checkoutLookVars(look) }
  const page = vars['--sf-bg'] ?? '#ffffff'
  const text = vars['--sf-text'] ?? '#121011'
  const low = (set: string, ink: string, fill: string, what: string, where = 'it'): string | null => {
    // An outlined button has no fill of its own.
    const ratio = set ? contrastRatio(ink, fill === 'transparent' ? page : fill) : null
    return ratio !== null && ratio < MIN_TEXT_CONTRAST ? `${what} is hard to read on ${where} (${ratio.toFixed(1)}:1). Aim for ${MIN_TEXT_CONTRAST}:1.` : null
  }
  return {
    page: look.bodyColor ? null : low(look.pageColor, text, page, 'The theme’s text'),
    heading: low(look.headingColor, look.headingColor, page, 'A heading', 'the page'),
    body: low(look.bodyColor, text, page, 'Text', 'the page'),
    link: low(look.linkColor, look.linkColor, page, 'A link', 'the page'),
    primary: low(look.primary.text || look.primary.fill, vars['--sf-button-ink'] ?? page, vars['--sf-button-bg'] ?? vars['--sf-brand'] ?? '#121011', 'The button’s text'),
    secondary: low(look.secondary.text || look.secondary.fill, vars['--sf-co-secondary-ink'] ?? text, vars['--sf-co-secondary-bg'] ?? page, 'The button’s text'),
  }
}
