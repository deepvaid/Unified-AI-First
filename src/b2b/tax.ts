// Buying without tax: what a store adds at checkout, and the certificate that lets a company buy without it. Pure rules:
// no Vue, no Pinia, no `@/` imports (`npm run test:b2b`).
//
// Staff decide, never the certificate by itself: somebody looks at it and says it is good. The decision is the whole
// business's, its shops included, and an order keeps what it was sold by, whatever is decided later.

import { money, parseDecimal, toDecimal, zero } from '../maropay/money.ts'
import type { Money } from '../maropay/money.ts'
import { DOCUMENT_TYPES } from './applications.ts'
import type { ApplicationDocument, TradeAddress } from './applications.ts'

/** What a store adds to the goods at checkout. A store without one charges no tax there. */
export interface StoreTax {
  /** "Sales tax". */
  label: string
  ratePct: number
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
  /** The company bought without it: by which certificate. */
  exempt?: { certificate: string; number?: string }
}

/** The tax on `goods`, after any discount and before delivery; undefined where the store charges none. */
export function taxLine(goods: Money, tax: StoreTax | undefined, decision: TaxDecision | undefined): TaxLine | undefined {
  if (!tax || tax.ratePct <= 0) return undefined
  if (decision?.exempt) return { ...tax, amount: toDecimal(zero(goods.currency)), exempt: { certificate: decision.certificate.name, ...(decision.number && { number: decision.number }) } }
  return { ...tax, amount: toDecimal(money(Math.round((goods.amount * tax.ratePct) / 100), goods.currency)) }
}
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

const isDocument = (value: unknown): value is ApplicationDocument => {
  const one = value as Partial<ApplicationDocument> | null
  return !!one && typeof one.id === 'string' && typeof one.name === 'string' && typeof one.size === 'number' && typeof one.addedAt === 'string' && DOCUMENT_TYPES.some(({ type }) => type === one.type)
}
export const areTaxDecisions = (value: unknown): value is Record<string, TaxDecision> =>
  !!value && typeof value === 'object' && !Array.isArray(value) && Object.values(value as Record<string, Partial<TaxDecision> | null>).every((one) => !!one && typeof one.exempt === 'boolean'
    && isDocument(one.certificate) && EXEMPTION_REASONS.some(({ value: reason }) => reason === one.reason) && typeof one.number === 'string' && typeof one.by === 'string' && typeof one.at === 'string')
