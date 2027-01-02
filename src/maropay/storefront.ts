import { termsLabels, canCharge, overBy, stoppedByLate, type companyCredit } from '../b2b/invoices.ts'
import { payWayOf } from '../b2b/payWays.ts'
import type { PayWay } from '../b2b/payWays.ts'
/**
 * What a shopper sees of a store's payment setup — the one derivation behind the
 * storefront's product page, cart, footer and checkout. A store offers every
 * provider it has at once: Maropay's ready methods beside the merchant's own
 * PayPal, Stripe, eWay, Afterpay or Zip, and the manual methods paid outside
 * the store. Cards and the wallets that ride on them come from exactly one
 * processor; a method the merchant's own account offers wins over the same
 * method through Maropay. The merchant's order, default, express switch and
 * pay-button words (the binding) apply to the whole list.
 *
 * Pure module — relative `.ts` imports only (see money.ts).
 */
import { formatMoney, money, subtract } from './money.ts'
import type { Money } from './money.ts'
import { PAY_BUTTON_LABELS, defaultCheckoutSettings } from './model.ts'
import type { MaropayAccountState, MaropayProvider, MethodCategory, PayButtonLabel, Payment, PaymentMethodCatalogEntry, ShopperFlow, StoreBinding } from './model.ts'
import { CARD_FAMILY, PROVIDER_SPECS, activeConnections, cardGateway, connectionOfferedMethods, isManualKind, lineupFor, methodFacts, providerLabel, storeProvidersFor } from './providers.ts'
import type { MethodFacts, ProviderConnection, StoreProviderSetup } from './providers.ts'
import { checkoutMethods } from './readiness.ts'
import { inOrder } from '../storefront/checkoutSettings.ts'

/** Cards are offered to shoppers under the store's checkout brand when Maropay takes them (F2). */
export const MAROPAY_SHOPPER_LABEL = 'Maropay'
export const CARD_BRANDS = ['Visa', 'Mastercard', 'Amex']

/** Methods that can show as one-tap buttons above the checkout form. */
export const EXPRESS_IDS = ['apple_pay', 'google_pay', 'paypal']
/** "4 interest-free payments" — whichever provider offers them. */
export const PAY_IN_4_IDS = ['klarna', 'afterpay_clearpay', 'zip']
const MONTHLY_IDS = ['affirm']

/** What an approved trade buyer's bank deposit is called at checkout (`tradeBankTransfer`). */
export const TRADE_BANK_TRANSFER_LABEL = 'Bank transfer'

/** Shopper order when the merchant hasn't arranged a method: cards lead, manual methods close. */
const CATEGORY_RANK: Record<MethodCategory, number> = { cards: 0, wallets: 1, bnpl: 2, local: 3, manual: 4 }

export interface ShopperMethod {
  /** Unique within an offer (one provider per method id), so it stays the radio value and the session's method. */
  id: string
  providerId: MaropayProvider
  providerLabel: string
  /** As the shopper reads it: Maropay's cards are "Maropay", a gateway's are "Credit or debit card", a manual method is its display name. */
  label: string
  caption: string
  category: MethodCategory
  /** Approved on the provider's own page (PayPal, buy now pay later). */
  redirects: boolean
  /** Confirmed by the bank days later. */
  delayed: boolean
  /** Manual methods: the merchant's checkout description, shown under the selected option. */
  description: string | null
  /** Manual methods: the merchant's payment instructions, shown once the order is placed. */
  instructions: string | null
  /** Offered to an approved trade buyer alone (`tradeBankTransfer`), by none of the store's own providers. */
  tradeOnly?: true
  disabled?: boolean
}

export type ShopperMethodBase = Omit<ShopperMethod, 'caption'>

export interface StorefrontOffer {
  /** Maropay takes (some of) this store's payments right now. */
  maropayLive: boolean
  /** Who takes cards at this checkout; null when nobody offers cards. */
  cardsVia: MaropayProvider | null
  /** Every provider with a method in the offer, in first-appearance order. */
  providers: Array<{ id: MaropayProvider; label: string }>
  /** One list across providers, in the merchant's order. */
  methods: ShopperMethod[]
  defaultMethodId: string | null
  /** One-tap buttons above the form, when the merchant shows them. */
  express: ShopperMethod[]
  /** "4 interest-free payments of $25.00 with Afterpay or Zip" — no line when `labels` is empty. */
  payIn4: { labels: string[]; amount: Money }
  /** "From $8.34/mo with Affirm". */
  monthly: { labels: string[]; amount: Money }
  /** Marks for "We accept" and the footer. */
  acceptedMarks: string[]
  payButton: PayButtonLabel
}

export interface StorefrontOfferOptions {
  /**
   * Offer the store's Maropay setup as if it were live — for the admin's "What shoppers see" preview
   * of a store that isn't live yet. `live` still tells the truth.
   */
  asIfLive?: boolean
  /** With `asIfLive`: who takes cards in the preview — Maropay (the Activate dialog's default) or the store's existing gateway. */
  cardsVia?: 'maropay' | 'existing'
  /** The order of method ids the checkout builder published (`payment.order`), over the store's own; empty: none. */
  order?: readonly string[]
  /** The methods the checkout builder hides: neither their marks nor their instalments are promised. */
  off?: readonly string[]
  /** Which of the express buttons the checkout builder shows. Absent: all of them. */
  shownExpress?: (methods: ShopperMethod[]) => ShopperMethod[]
  /** How the store writes an amount, for the instalment captions. Absent: Maropay's own "$94.19". */
  format?: (amount: Money) => string
  /**
   * The shopper is an approved trade buyer on a store that lets trade buyers pay by bank transfer:
   * "Bank transfer" closes the list when the store's own providers offer no bank deposit. The store
   * connects nothing for it, and no other shopper is offered it.
   */
  tradeBankTransfer?: boolean
  tradeCredit?: ReturnType<typeof companyCredit>
  /** The ways the shopper's customer group is not shown (src/b2b/payWays.ts). */
  hiddenWays?: readonly PayWay[]
  companyName?: string
}

function fraction(amount: Money, parts: number): Money {
  return money(Math.ceil(amount.amount / parts), amount.currency)
}

function bindingOf(state: MaropayAccountState, channelId: string): StoreBinding | null {
  return state.bindings.find((b) => b.channelId === channelId) ?? null
}

/**
 * Who takes cards: the store's pointer when it can, else Maropay when it is on with cards,
 * else the merchant's own gateway. A preview overrides the pointer with the dialog's choice.
 */
function cardProcessorFor(setup: StoreProviderSetup, maropayCards: boolean, preview: 'maropay' | 'existing' | null): MaropayProvider | null {
  const gateway = cardGateway(setup)?.kind ?? null
  const wanted = preview ? (preview === 'existing' ? gateway : 'maropay') : setup.cardProcessor
  if (wanted === 'maropay') return maropayCards ? 'maropay' : gateway
  // cardGateway already prefers the pointer when it names an active connection that offers cards.
  if (wanted !== null && wanted === gateway) return gateway
  return maropayCards ? 'maropay' : gateway
}

function shopperMethod(facts: MethodFacts, providerId: MaropayProvider, connection: ProviderConnection | null): ShopperMethodBase {
  const manual = connection?.manual ?? null
  return {
    id: facts.id,
    providerId,
    providerLabel: providerLabel(providerId),
    label: facts.id === 'card' ? (providerId === 'maropay' ? MAROPAY_SHOPPER_LABEL : 'Credit or debit card') : manual ? manual.displayName : facts.label,
    category: facts.category,
    redirects: facts.redirects,
    delayed: facts.delayed,
    description: manual?.checkoutDescription ?? null,
    instructions: manual?.paymentInstructions ?? null,
  }
}

/**
 * The amount-free list: which methods this store offers, through which provider, in shopper
 * order. The adapter resolves a checkout's provider from it and checkout options are validated
 * against it, so the shopper, the merchant's preview and the "server" never disagree.
 */
export function resolveShopperMethods(state: MaropayAccountState, channelId: string, options: StorefrontOfferOptions = {}): ShopperMethodBase[] {
  const binding = bindingOf(state, channelId)
  const setup = storeProvidersFor(state, channelId)
  const live = binding?.activation === 'live'
  const maropayOn = live || (!!options.asIfLive && !!binding)
  const preview = !live && options.asIfLive && binding ? options.cardsVia ?? 'maropay' : null
  const maropayReady = maropayOn && binding ? checkoutMethods(state, binding) : []
  const processor = cardProcessorFor(setup, maropayReady.some((m) => m.id === 'card'), preview)
  const view = { cardProcessor: processor }
  const candidates: ShopperMethodBase[] = []
  // The merchant's own providers first: they win a method they share with Maropay.
  for (const connection of activeConnections(setup)) {
    for (const method of connectionOfferedMethods(connection, view)) {
      const facts = methodFacts(state, method.methodId)
      if (!facts || candidates.some((c) => c.id === method.methodId)) continue
      candidates.push(shopperMethod(facts, connection.kind, connection))
    }
  }
  if (binding && maropayOn) {
    for (const m of maropayReady) {
      if (CARD_FAMILY.includes(m.id) && processor !== 'maropay') continue
      if (candidates.some((c) => c.id === m.id)) continue
      candidates.push(shopperMethod(m, 'maropay', null))
    }
  }
  // A trade buyer's bank transfer: the bank deposit method as its spec describes it, under its own name.
  // It is in no lineup, so it sorts after every provider the store arranged.
  const deposit = options.tradeBankTransfer && !candidates.some((c) => c.id === 'bank_deposit') ? methodFacts(state, 'bank_deposit') : null
  const depositSpec = PROVIDER_SPECS.bank_deposit.manual
  if (deposit && depositSpec) {
    candidates.push({
      id: deposit.id,
      providerId: 'bank_deposit',
      providerLabel: providerLabel('bank_deposit'),
      label: TRADE_BANK_TRANSFER_LABEL,
      category: deposit.category,
      redirects: deposit.redirects,
      delayed: deposit.delayed,
      description: depositSpec.checkoutDescription,
      instructions: depositSpec.paymentInstructions,
      tradeOnly: true,
    })
  }
  const credit = options.tradeCredit
  if (credit && credit.paymentTerms !== 'none') {
    candidates.push({
      id: 'on_account', providerId: 'bank_deposit', providerLabel: 'Company credit', category: 'manual',
      label: 'Pay on account (' + termsLabels[credit.paymentTerms] + ')', redirects: false, delayed: false,
      description: 'The invoice will appear on your order.', instructions: null, tradeOnly: true,
    })
  }
  // The lineup orders providers; inside a provider's slot the binding's method order applies
  // (Maropay's "Order at checkout"), then the ladder, then the catalogue.
  const lineup = lineupFor(setup, { maropay: maropayOn, processor })
  const order = binding?.methodOrder ?? []
  const catalogueIndex = (id: string) => {
    const i = state.methods.findIndex((m) => m.id === id)
    return i === -1 ? state.methods.length : i
  }
  const slot = (m: ShopperMethodBase) => {
    const i = lineup.indexOf(m.providerId)
    return i === -1 ? lineup.length : i
  }
  const rank = (m: ShopperMethodBase) => slot(m) * 10_000 + (order.includes(m.id) ? order.indexOf(m.id) : order.length + CATEGORY_RANK[m.category] * 100 + catalogueIndex(m.id))
  return candidates.sort((a, b) => rank(a) - rank(b))
}

function caption(m: ShopperMethodBase, amount: Money, format: (amount: Money) => string): string {
  if (m.category === 'manual') return m.description ?? 'Paid outside the store'
  switch (m.id) {
    case 'card': return m.providerId === 'maropay' ? 'Credit or debit card' : 'Enter your card details'
    case 'apple_pay': return 'Pay with Face ID or Touch ID'
    case 'google_pay': return 'Pay with a card saved to your Google account'
    case 'paypal': return 'Log in to PayPal to pay'
  }
  if (PAY_IN_4_IDS.includes(m.id)) return `4 interest-free payments of ${format(fraction(amount, 4))}`
  if (MONTHLY_IDS.includes(m.id)) return `Monthly payments from ${format(fraction(amount, 12))}/mo`
  return m.delayed ? 'Pay from your bank account. The bank confirms in a few business days.' : 'Pay from your bank account'
}

/**
 * Maropay's ready methods as the merchant arranged them: the checkout builder's order first (`order`,
 * see StorefrontOfferOptions), then the one saved here, then the rest in catalogue order.
 */
export function orderedCheckoutMethods(state: MaropayAccountState, binding: StoreBinding, order: readonly string[]): PaymentMethodCatalogEntry[] {
  const ready = checkoutMethods(state, binding)
  return inOrder(ready.map((m) => m.id), [...order, ...binding.methodOrder]).map((id) => ready.find((m) => m.id === id)!)
}

/** `amount` drives the instalment figures: the product price on a product page, the cart total at checkout. */
export function storefrontOffer(state: MaropayAccountState, channelId: string, amount: Money, options: StorefrontOfferOptions = {}): StorefrontOffer {
  const binding = bindingOf(state, channelId)
  const own = resolveShopperMethods(state, channelId, options).filter((m) => !options.hiddenWays?.includes(payWayOf(m))).map((m) => {
    const format = options.format ?? formatMoney
    const credit = options.tradeCredit
    if (m.id !== 'on_account' || !credit) return { ...m, caption: caption(m, amount, format) }
    const disabled = !canCharge(credit, amount)
    const company = options.companyName ?? 'Company'
    const available = format(credit.available)
    const over = overBy(credit, amount)
    const note = amount.currency !== credit.available.currency ? 'Use another method for this currency.'
      : stoppedByLate(credit) ? format(credit.late) + ' is overdue. Pay that first, or use another payment method.'
      : over && !disabled ? 'This order is ' + format(over) + ' over your available credit of ' + available + '. You can place it: we look at it before it is packed, and email you.'
      : disabled ? 'This order is ' + format(subtract(amount, credit.available)) + ' over your available credit of ' + available
        + '. Use another payment method or ask the store to raise your limit.' : available + ' available credit'
    return { ...m, disabled, caption: company + ' · ' + note }
  })
  const methods = inOrder(own.map((m) => m.id), options.order ?? []).map((id) => own.find((m) => m.id === id)!)
  const cardsVia = methods.find((m) => m.id === 'card')?.providerId ?? null
  const checkout = binding?.checkout ?? defaultCheckoutSettings()
  const preferred = binding?.defaultMethodId ?? null
  // The express buttons have an order of their own in the builder.
  const wallets = checkout.expressWallets ? own.filter((m) => EXPRESS_IDS.includes(m.id)) : []
  const express = options.shownExpress?.(wallets) ?? wallets
  const listed = methods.filter((m) => !options.off?.includes(m.id))
  const labelsOf = (ids: string[]) => listed.filter((m) => ids.includes(m.id)).map((m) => m.label)
  const providers: StorefrontOffer['providers'] = []
  for (const m of methods) if (!providers.some((p) => p.id === m.providerId)) providers.push({ id: m.providerId, label: m.providerLabel })
  return {
    maropayLive: binding?.activation === 'live',
    cardsVia,
    providers,
    methods,
    defaultMethodId: methods.some((m) => m.id === preferred) ? preferred : methods[0]?.id ?? null,
    express,
    payIn4: { labels: labelsOf(PAY_IN_4_IDS), amount: fraction(amount, 4) },
    monthly: { labels: labelsOf(MONTHLY_IDS), amount: fraction(amount, 12) },
    // A manual method's mark is its kind ("Bank deposit"), whatever the merchant calls it at checkout.
    // A trade buyer's bank transfer is no provider of the store's, so its mark is the name checkout gives it.
    // A method hidden from the list is still a way to pay while it has an express button.
    acceptedMarks: [...new Set(methods.filter((m) => listed.includes(m) || express.some((e) => e.id === m.id)).flatMap((m) =>
      m.id === 'card'
        ? (m.providerId === 'maropay' ? [MAROPAY_SHOPPER_LABEL, ...CARD_BRANDS] : CARD_BRANDS)
        : [isManualKind(m.providerId) && !m.tradeOnly ? providerLabel(m.providerId) : m.label]))],
    payButton: checkout.payButtonLabel,
  }
}

/** The pay button's words for the chosen method: redirects say where the shopper goes next; a manual method only places the order. */
export function payButtonText(method: Pick<ShopperMethod, 'id' | 'label' | 'redirects' | 'category'> | null, label: PayButtonLabel, amount: Money, format: (amount: Money) => string = formatMoney): string {
  if (method?.id === 'paypal') return 'Pay with PayPal'
  if (method?.redirects) return `Continue to ${method.label}`
  if (method?.category === 'manual') return 'Place order'
  return PAY_BUTTON_LABELS[label].replace('{amount}', format(amount))
}

/** "Paid with" on the confirmation: Maropay's cards carry the brand (F2); everything else is just the method. */
export function paidWithText(p: Pick<Payment, 'provider' | 'methodId' | 'methodLabel' | 'status'>): string {
  if (isManualKind(p.provider)) return p.status === 'processing' ? `${p.methodLabel} — awaiting payment` : p.methodLabel
  if (p.methodId === 'card' && p.provider === 'maropay') return `${MAROPAY_SHOPPER_LABEL} · ${p.methodLabel}`
  return p.methodLabel
}

/** The brand from the number's first digit — the three brands this prototype knows; anything else is a generic card. */
export function cardBrand(number: string): string | null {
  const digits = number.replace(/\D/g, '')
  if (/^4/.test(digits)) return 'Visa'
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard'
  if (/^3[47]/.test(digits)) return 'Amex'
  return digits ? 'Card' : null
}

/** "Visa •••• 4242" for the number actually typed, so the receipt and the merchant's records agree. */
export function cardLabel(number: string): string | null {
  const digits = number.replace(/\D/g, '')
  const brand = cardBrand(number)
  return brand && digits.length >= 4 ? `${brand} •••• ${digits.slice(-4)}` : null
}

/**
 * A short reference shoppers can quote ("MP-7F3K-92QD"): deterministic from the payment id, never
 * the processor's own reference, and without letters that read as digits.
 */
export function shopperReference(paymentId: string): string {
  const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let h1 = 0x811c9dc5
  let h2 = 0x01000193
  for (const ch of paymentId) {
    h1 = Math.imul(h1 ^ ch.charCodeAt(0), 0x01000193) >>> 0
    h2 = Math.imul(h2 + ch.charCodeAt(0), 0x5bd1e995) >>> 0
  }
  const chars = (seed: number) => Array.from({ length: 4 }, (_, i) => ALPHABET[Math.floor(seed / ALPHABET.length ** i) % ALPHABET.length]).join('')
  return `MP-${chars(h1)}-${chars(h2)}`
}

// ── Test cards ────────────────────────────────────────────────────────────

/** Card numbers that pick the outcome in this prototype, on any card processor; any other valid number pays. */
export const TEST_CARDS: ReadonlyArray<{ number: string; flow: ShopperFlow; label: string }> = [
  { number: '4242 4242 4242 4242', flow: 'success', label: 'Pays straight away' },
  { number: '4000 0025 0000 3155', flow: 'auth_required', label: 'The bank asks the shopper to confirm' },
  { number: '4000 0000 0000 0002', flow: 'declined', label: 'The bank declines it' },
]

/** The checkout flow a payment runs: manual methods place the order, wallets pay, redirects leave for the provider, bank debits confirm later, cards follow the test number. */
export function flowForMethod(method: Pick<ShopperMethod, 'category' | 'redirects' | 'delayed'>, cardNumber = ''): ShopperFlow {
  if (method.category === 'manual') return 'manual'
  if (method.delayed) return 'delayed'
  if (method.redirects) return 'redirect'
  if (method.category !== 'cards') return 'success'
  const digits = cardNumber.replace(/\D/g, '')
  return TEST_CARDS.find((c) => c.number.replace(/\s/g, '') === digits)?.flow ?? 'success'
}

export interface CardInput {
  number: string
  /** MM / YY */
  expiry: string
  cvc: string
}

/** Field messages for the card form; empty when it can be sent. */
export function cardErrors(card: CardInput, now: number): Partial<Record<keyof CardInput, string>> {
  const errors: Partial<Record<keyof CardInput, string>> = {}
  if (!/^\d{13,19}$/.test(card.number.replace(/\s/g, ''))) errors.number = 'Enter the long number on the front of the card.'
  const expiry = /^(\d{2})\s*\/\s*(\d{2})$/.exec(card.expiry.trim())
  const month = expiry ? Number(expiry[1]) : 0
  if (!expiry || month < 1 || month > 12) errors.expiry = 'Enter the expiry date as MM / YY.'
  // A card works until the end of its expiry month.
  else if (new Date(2000 + Number(expiry[2]), month, 1).getTime() <= now) errors.expiry = 'This card has expired.'
  if (!/^\d{3,4}$/.test(card.cvc.trim())) errors.cvc = 'Enter the 3 or 4-digit security code.'
  return errors
}
