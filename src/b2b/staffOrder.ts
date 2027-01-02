// An order staff take for a company, by phone or email: its lines at the company's own prices, a price staff set instead,
// what stops it, and how it can be paid. Pure rules: no Vue, no Pinia, no `@/` imports (`npm run test:b2b`).
//
// It is the same order the company's buyer would place in the store: the same price lists and pack sizes (quantity.ts),
// the same credit and invoice (invoices.ts). Only a price may be set by hand, and then the order says who did it.

import { fromDecimal, money, parseDecimal, subtract, sum } from '../maropay/money.ts'
import type { Money } from '../maropay/money.ts'
import type { TradeBuyer } from './accounts.ts'
import { canCharge, invoiceDate, overBy, shiftDay, stoppedByLate, termsLabels } from './invoices.ts'
import type { PayWay } from './payWays.ts'
import type { companyCredit } from './invoices.ts'
import { linePriceList } from './pricing.ts'
import type { LinePriceList } from './pricing.ts'
import { cheaperFrom, priceAt, qtyProblem, startOf } from './quantity.ts'
import type { ItemTerms, PriceNow, PriceStep } from './quantity.ts'

/** A line as staff fill it in: a quantity half typed is a string. */
export interface StaffLine {
  productId: number
  variantId?: number
  qty: number | string
  /** The price for one, set by hand. Absent: the company's own. */
  priceSet?: string
}
export const lineKeyOf = ({ productId, variantId }: Pick<StaffLine, 'productId' | 'variantId'>): string => (variantId === undefined ? String(productId) : `${productId}/${variantId}`)

/** A price somebody set on an order, kept on its line: who, and what the company's price was. */
export interface PriceSet { by: string; instead: string }

export interface StaffPrice {
  /** What one costs on this order. */
  unit: string
  /** What it would cost by the company's price lists, or the store. */
  own: string
  /** The store's price for everyone. */
  usual: string
  /** The price list that gives `own`; null at the store's price. */
  now: PriceNow | null
  /** Staff set another price than the company's own. */
  changed: boolean
  /** Why the line cannot be ordered as it is; '' when it can. */
  problem: string
  cheaper: PriceStep | null
  total: Money
}

const PRICE = /^\d{1,7}(\.\d{1,2})?$/
export const isPriceText = (text: string): boolean => PRICE.test(text.trim())
const wholeOf = (qty: StaffLine['qty']): number => (String(qty).trim() === '' ? 0 : Number(qty))

/** One line, priced for the company. `terms` are its price lists for the product; null where none has it. */
export function staffPrice({ qty, priceSet }: Pick<StaffLine, 'qty' | 'priceSet'>, usual: string, currency: string, terms: ItemTerms | null): StaffPrice {
  const count = wholeOf(qty)
  const whole = Number.isInteger(count) && count >= 1
  // A quantity the lists do not sell shows the price for the smallest order, as the store does, and says why it cannot go.
  const now = terms && (priceAt(terms, count) ?? priceAt(terms, startOf(terms)))
  const own = now?.price ?? usual
  const unit = priceSet === undefined ? own : isPriceText(priceSet) ? Number(priceSet).toFixed(2) : own
  const each = parseDecimal(unit, currency) ?? fromDecimal(0, currency)
  return {
    unit, own, usual, now,
    changed: priceSet !== undefined && isPriceText(priceSet) && Number(priceSet) !== Number(own),
    problem: !whole ? 'Enter a whole number.' : priceSet !== undefined && !isPriceText(priceSet) ? 'Enter a price, like 41.00.' : terms ? qtyProblem(terms, count) : '',
    cheaper: terms && whole && priceSet === undefined ? cheaperFrom(terms, count) : null,
    total: money(each.amount * (whole ? count : 0), currency),
  }
}
/** What an order keeps of a line's price: the list it was sold by, or who set it. */
export function priceRecord({ changed, now, own, usual }: StaffPrice, by: string): { priceList?: LinePriceList; priceSet?: PriceSet } {
  if (changed) return { priceSet: { by, instead: own } }
  return now ? { priceList: linePriceList(now, usual) } : {}
}
export const totalOf = (prices: readonly StaffPrice[], currency: string): Money => sum(prices.map(({ total }) => total), currency)

/** More of a product that is on the order already goes on its line; a new one starts with the smallest order. */
export function addStaffLine(lines: readonly StaffLine[], added: Pick<StaffLine, 'productId' | 'variantId'>, qty: number): StaffLine[] {
  const key = lineKeyOf(added)
  const there = lines.find((line) => lineKeyOf(line) === key)
  if (!there) return [...lines, { ...added, qty }]
  return lines.map((line) => (line === there ? { ...line, qty: (wholeOf(line.qty) || 0) + qty } : line))
}

/** Who may have ordered for a company: its own buyers, then whoever manages the whole business. */
export function orderersOf(company: { id: string }, members: readonly TradeBuyer[], admin: TradeBuyer | undefined): TradeBuyer[] {
  return [...members.filter(({ companyId }) => companyId === company.id), ...(admin && !members.some(({ id }) => id === admin.id) ? [admin] : [])]
}

/** A draft the company order page can open: it is a company's, and has nothing that page does not keep (a discount on all of it, an item typed in). */
export const isCompanyDraft = ({ companyId, discount, lineItems }: { companyId?: string; discount: { type: string }; lineItems: readonly { custom: boolean }[] }): boolean =>
  !!companyId && discount.type === 'None' && lineItems.every(({ custom }) => !custom)

export type PayBy = 'on_account' | 'bank_transfer' | 'link'
export interface PayChoice {
  id: PayBy
  title: string
  detail: string
  /** It cannot be used for this order; `detail` says why. */
  off: boolean
}
/** How a company can pay for an order of `total`, the way it usually pays first. */
export function payChoices({ credit, bankTransfer, total, today, format, hidden = [] }: {
  credit: ReturnType<typeof companyCredit>
  bankTransfer: boolean
  total: Money
  today: string
  format: (amount: Money) => string
  /** The ways their customer group is not shown (payWays.ts). */
  hidden?: readonly PayWay[]
}): PayChoice[] {
  const choices: PayChoice[] = []
  if (credit.paymentTerms !== 'none' && !hidden.includes('account')) {
    const due = invoiceDate(shiftDay(today, Number(credit.paymentTerms.slice(3))))
    const fits = total.amount === 0 ? !stoppedByLate(credit) : canCharge(credit, total)
    const over = overBy(credit, total)
    choices.push({
      id: 'on_account', title: `On account, ${termsLabels[credit.paymentTerms]}`, off: !fits,
      detail: stoppedByLate(credit) ? `${format(credit.late)} is overdue, so nothing more goes on account.` : fits && over ? `${format(over)} over its credit. The order waits until somebody lets it go.` : fits ? `Due ${due}. ${format(credit.available)} of credit left before this order.` : `${format(subtract(total, credit.available))} over the ${format(credit.available)} of credit it has left.`,
    })
  }
  if (bankTransfer && !hidden.includes('bank')) choices.push({ id: 'bank_transfer', title: 'Bank transfer', off: false, detail: 'The order waits for payment until you record the money.' })
  choices.push({ id: 'link', title: 'Payment link', off: false, detail: 'Stays a draft until they pay with the link you send.' })
  return choices
}
/** The choice made, or the first that can be used: never one that cannot. */
export const payableBy = (choices: readonly PayChoice[], chosen: PayBy | null): PayBy =>
  (choices.find(({ id, off }) => id === chosen && !off) ?? choices.find(({ off }) => !off))?.id ?? 'link'

/** What is still missing before the order can go, in the order of the page. */
export function staffOrderGaps({ company, buyer, lines, poNumber }: { company: boolean; buyer: boolean; lines: readonly StaffPrice[]; poNumber: string }): string[] {
  return [
    ...(company ? [] : ['Choose a company.']),
    ...(company && !buyer ? ['Choose who ordered.'] : []),
    ...(lines.length ? [] : ['Add a product.']),
    ...(lines.some(({ problem }) => problem) ? ['Put right the lines in red.'] : []),
    ...(poNumber.trim().length > 50 ? ['PO number must be 50 characters or fewer.'] : []),
  ]
}
