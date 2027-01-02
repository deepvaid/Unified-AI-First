// Buying without tax: what a store adds at checkout, and the certificate that lets a company buy without it. Pure rules:
// no Vue, no Pinia, no `@/` imports (`npm run test:b2b`).
//
// Staff decide, never the certificate by itself: somebody looks at it and says it is good. The decision is the whole
// business's, its shops included, and an order keeps what it was sold by, whatever is decided later.

import { money, parseDecimal, subtract, toDecimal, zero } from '../maropay/money.ts'
import type { Money } from '../maropay/money.ts'
import { DOCUMENT_TYPES } from './applications.ts'
import type { ApplicationDocument, TradeAddress } from './applications.ts'

/** A store's tax. A store without one charges none. */
export interface StoreTax {
  /** "Sales tax", "GST". */
  label: string
  ratePct: number
  /** Its prices have the tax in them, as in Australia. Absent: it is added to the goods at checkout, as in the United States. */
  included?: true
}

/** The tax in a sentence: "sales tax", but "GST". */
export const taxName = ({ label }: Pick<StoreTax, 'label'>): string => (label === label.toUpperCase() ? label : label.toLowerCase())
/** What stands beside a price without it: "ex GST". */
export const exTax = (tax: Pick<StoreTax, 'label'>): string => `ex ${taxName(tax)}`

/**
 * Whether a business buyer is shown prices without the store's tax. Only where prices have it in them: then
 * it comes off for a store that shows its business buyers prices without it (`withoutTax`), and always for
 * a company that buys without tax.
 */
export const showsWithoutTax = (tax: StoreTax | undefined, settings: { withoutTax: boolean }, decision: TaxDecision | undefined): boolean =>
  !!tax?.included && tax.ratePct > 0 && (settings.withoutTax || !!decision?.exempt)

/** An amount that has the tax in it, without it. */
export const withoutTax = (amount: Money, ratePct: number): Money => money(Math.round(amount.amount / (1 + ratePct / 100)), amount.currency)

interface Priced { price: string; compareAtPrice?: string }
/** A product with the tax taken out of every price on it. What a price list makes of it is worked out after, so all of it adds up. */
export function atPricesWithoutTax<T extends Priced & { detail?: { variantsList: Priced[] }; components?: { price: string }[] }>(product: T, ratePct: number, currency: string): T {
  const less = (price: string): string => {
    const amount = parseDecimal(price, currency)
    return amount ? toDecimal(withoutTax(amount, ratePct)) : price
  }
  const cut = <I extends Priced>(item: I): I => ({ ...item, price: less(item.price), ...(item.compareAtPrice && { compareAtPrice: less(item.compareAtPrice) }) })
  return {
    ...cut(product),
    ...(product.detail && { detail: { ...product.detail, variantsList: product.detail.variantsList.map(cut) } }),
    ...(product.components && { components: product.components.map((part) => ({ ...part, price: less(part.price) })) }),
  }
}
/** Price lists with the tax taken out of the prices written in them: a merchant types those as the store's own, tax in. */
export function listsWithoutTax<M extends { list: { items?: { steps: { price: string }[] }[] } }>(matches: readonly M[], ratePct: number, currency: string): M[] {
  const less = (price: string): string => { const amount = parseDecimal(price, currency); return amount ? toDecimal(withoutTax(amount, ratePct)) : price }
  return matches.map((match) => (match.list.items ? { ...match, list: { ...match.list, items: match.list.items.map((item) => ({ ...item, steps: item.steps.map((step) => ({ ...step, price: less(step.price) })) })) } } : match))
}

export const EXEMPTION_REASONS = [
  { value: 'resale', label: 'They sell it on' },
  { value: 'nonprofit', label: 'Charity or non-profit' },
  { value: 'government', label: 'Government' },
  { value: 'other', label: 'Another reason' },
] as const
export type ExemptionReason = (typeof EXEMPTION_REASONS)[number]['value']
export const reasonLabel = (reason: ExemptionReason): string => EXEMPTION_REASONS.find(({ value }) => value === reason)?.label ?? reason

/** What staff decided about a company's tax, by the certificate they looked at. */
export interface TaxDecision {
  /** They buy without tax. False: they pay it again, though they have a certificate. */
  exempt: boolean
  /** The tax it was about: a certificate for a sales tax says nothing once the store charges GST. */
  tax?: string
  certificate: ApplicationDocument
  reason: ExemptionReason
  /** The number on the certificate; '' when it has none. */
  number: string
  by: string
  /** ISO date-time. */
  at: string
}

/** Tax on an order, as it was then. */
export interface TaxLine {
  label: string
  ratePct: number
  /** '0.00' without tax. */
  amount: string
  /** It is in the prices already: nothing is added for it. */
  included?: true
  /** The company bought without it: by which certificate. */
  exempt?: { certificate: string; number?: string }
}

/**
 * The tax on `goods`, after any discount and before delivery; undefined where the store charges none.
 * `without`: the goods are at prices without it (showsWithoutTax), so it is added though the store's prices have it in them.
 */
export function taxLine(goods: Money, tax: StoreTax | undefined, decision: TaxDecision | undefined, without = false): TaxLine | undefined {
  if (!tax || tax.ratePct <= 0) return undefined
  const { label, ratePct } = tax
  if (decision?.exempt) return { label, ratePct, amount: toDecimal(zero(goods.currency)), exempt: { certificate: decision.certificate.name, ...(decision.number && { number: decision.number }) } }
  if (tax.included && !without) return { label, ratePct, amount: toDecimal(subtract(goods, withoutTax(goods, ratePct))), included: true }
  return { label, ratePct, amount: toDecimal(money(Math.round((goods.amount * ratePct) / 100), goods.currency)) }
}
/** What the tax puts on top of the goods: nothing when it is in their prices. */
export const taxAdded = (line: TaxLine | undefined, currency: string): Money => (line?.included ? zero(currency) : taxAmount(line, currency))
export const taxAmount = (line: TaxLine | undefined, currency: string): Money => (line && parseDecimal(line.amount, currency)) || zero(currency)
/** "Sales tax 7.5%", or "Sales tax" for a company that pays none. */
export const taxLabel = ({ label, ratePct, exempt }: TaxLine): string => (exempt ? label : `${label} ${ratePct}%`)

/**
 * The certificate somebody still has to look at: the newest one a company sent, while nothing was
 * decided since it came. Undefined when there is none, or when what they sent is what was decided on.
 */
export function certificateToCheck(sent: readonly ApplicationDocument[], decision: TaxDecision | undefined): ApplicationDocument | undefined {
  const newest = sent.filter(({ kind }) => kind === 'resale-certificate').reduce<ApplicationDocument | undefined>((last, one) => (!last || one.addedAt > last.addedAt ? one : last), undefined)
  return newest && (!decision || (newest.id !== decision.certificate.id && newest.addedAt > decision.at)) ? newest : undefined
}

export type TaxStanding = 'exempt' | 'check' | 'pays'
export const taxStanding = (sent: readonly ApplicationDocument[], decision: TaxDecision | undefined): TaxStanding =>
  (certificateToCheck(sent, decision) && !decision?.exempt ? 'check' : decision?.exempt ? 'exempt' : 'pays')

/** What a company's certificate has to say, so whoever looks at it need not look it up. */
export function factsToFind(legalName: string, taxId: string, { line1, city, region, postalCode }: TradeAddress): { label: string; value: string }[] {
  return [
    { label: 'Business', value: legalName },
    { label: 'Tax ID', value: taxId || 'They gave none' },
    { label: 'Address', value: [line1, city, [region, postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', ') },
  ]
}

/** What is missing before a company can buy without tax. */
export function exemptionProblems({ certificate, checked }: { certificate: ApplicationDocument | undefined; checked: boolean }): { certificate?: string; checked?: string } {
  return { ...(certificate ? {} : { certificate: 'Add their certificate. It has to be on file.' }), ...(checked ? {} : { checked: 'Look at the certificate first, then tick this.' }) }
}

export const isStoreTax = (value: unknown): value is StoreTax => {
  const tax = value as Partial<StoreTax> | null
  return !!tax && typeof tax === 'object' && typeof tax.label === 'string' && !!tax.label.trim() && typeof tax.ratePct === 'number' && tax.ratePct > 0 && tax.ratePct < 100 && (tax.included === undefined || tax.included === true)
}

const isDocument = (value: unknown): value is ApplicationDocument => {
  const one = value as Partial<ApplicationDocument> | null
  return !!one && typeof one.id === 'string' && typeof one.name === 'string' && typeof one.size === 'number' && typeof one.addedAt === 'string' && DOCUMENT_TYPES.some(({ type }) => type === one.type)
}
export const areTaxDecisions = (value: unknown): value is Record<string, TaxDecision> =>
  !!value && typeof value === 'object' && !Array.isArray(value) && Object.values(value as Record<string, Partial<TaxDecision> | null>).every((one) => !!one && typeof one.exempt === 'boolean'
    && isDocument(one.certificate) && EXEMPTION_REASONS.some(({ value: reason }) => reason === one.reason) && typeof one.number === 'string' && typeof one.by === 'string' && typeof one.at === 'string')
