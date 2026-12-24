/**
 * The sale open at the register and the ones parked, as the browser keeps them, and what is checked
 * when a parked sale is resumed. Pure (tests/pos/registerDesk.test.ts). A parked sale takes no stock.
 */
import type { Coupon, CouponResult, LineDiscount } from './saleModel.ts'
import { PAY_METHODS } from './splitPayment.ts'
import type { Payment } from './splitPayment.ts'

export interface CartLine {
  id: string              // stable per-line key
  sku: string
  name: string            // base product name (variant split off)
  variant: string | null  // e.g. "Black / M"
  originalPrice: number   // catalog unit price when it was added
  price: number           // actual unit sell price (override target)
  qty: number
  note: string            // '' = no note
  discount: LineDiscount | null
}

export interface OpenSale {
  lines: CartLine[]
  orderDiscount: LineDiscount | null
  coupon: Coupon | null
  /** The loyalty member on it (Contact.id). */
  customerId: number | null
  /** Payments already taken towards it (a split payment under way). */
  payments: Payment[]
  /** The tip chosen, in percent. Kept for a split payment under way. */
  tipPct?: number
}

export interface ParkedSale {
  id: string
  /** What the cashier called it, or the customer's name. Empty: it goes by its time. */
  name: string
  /** ISO date and time it was parked. */
  at: string
  locationId: string
  sale: OpenSale
  /** What the store was short of already, by SKU (shortUnits). Absent on one parked before this was kept. */
  short?: Record<string, number>
}

export interface RegisterDesk {
  /** The store the register was last used at. */
  locationId: string
  open: OpenSale
  /** Newest first, every store's. */
  parked: ParkedSale[]
}

export const emptySale = (): OpenSale => ({ lines: [], orderDiscount: null, coupon: null, customerId: null, payments: [] })
export const emptyDesk = (): RegisterDesk => ({ locationId: '', open: emptySale(), parked: [] })

/** A custom sale is not on the price list and holds no stock. */
const isCustom = (sku: string) => sku.startsWith('CUSTOM-')

export interface SaleLookup {
  /** The price on the list now; undefined when the item is no longer on it, 0 when the cashier keys it in. */
  price: (sku: string) => number | undefined
  onHand: (sku: string) => number
  coupon: (code: string) => CouponResult
  money: (amount: number) => string
}

/** The units a sale has beyond what the store holds, by SKU: only those it is short of. */
export function shortUnits(lines: readonly CartLine[], onHand: SaleLookup['onHand']): Record<string, number> {
  const units: Record<string, number> = {}
  for (const line of lines) if (!isCustom(line.sku)) units[line.sku] = (units[line.sku] ?? 0) + line.qty
  return Object.fromEntries(Object.entries(units).map(([sku, qty]) => [sku, qty - Math.max(0, onHand(sku))] as const).filter(([, over]) => over > 0))
}

/**
 * A parked sale as it stands today: prices follow the list (one the cashier set stays), a coupon that
 * no longer holds comes off, and `changes` says each of these, and any line the store is shorter of
 * than it was when the sale was parked (`shortBefore`).
 */
export function checkAgain(sale: OpenSale, now: SaleLookup, shortBefore: Record<string, number> = {}): { sale: OpenSale; changes: string[] } {
  const changes: string[] = []
  const lines = sale.lines.map((line) => {
    if (isCustom(line.sku)) return line
    const price = now.price(line.sku)
    if (price === undefined) {
      changes.push(`${line.name} is no longer on the price list. It stays at ${now.money(line.price)}.`)
      return line
    }
    if (price <= 0 || price === line.originalPrice) return line
    if (line.price !== line.originalPrice) {
      changes.push(`${line.name} is now ${now.money(price)} on the price list. The price you set, ${now.money(line.price)}, stays.`)
      return { ...line, originalPrice: price }
    }
    changes.push(`${line.name} is now ${now.money(price)}, not ${now.money(line.price)}.`)
    return { ...line, originalPrice: price, price }
  })

  for (const [sku, over] of Object.entries(shortUnits(lines, now.onHand))) {
    if (over <= (shortBefore[sku] ?? 0)) continue
    const held = Math.max(0, now.onHand(sku))
    changes.push(`${lines.find((line) => line.sku === sku)!.name}: ${held + over} on the sale, ${held} in stock here.`)
  }

  let coupon = sale.coupon
  if (coupon) {
    const result = now.coupon(coupon.code)
    if (!result.ok) {
      changes.push(`Coupon ${coupon.code} came off: ${result.reason.charAt(0).toLowerCase()}${result.reason.slice(1)}.`)
      coupon = null
    } else {
      if (result.coupon.kind !== coupon.kind || result.coupon.value !== coupon.value) changes.push(`Coupon ${coupon.code} takes off a different amount now.`)
      coupon = result.coupon
    }
  }
  return { sale: { ...sale, lines, coupon }, changes }
}

/* ── Reading it back ───────────────────────────────────────────── */

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const isAmount = (value: unknown): boolean => typeof value === 'number' && Number.isFinite(value) && value >= 0
const isText = (value: unknown): value is string => typeof value === 'string'
const isOff = (value: unknown): boolean => isObject(value) && (value.kind === 'percent' || value.kind === 'amount') && isAmount(value.value)

function isLine(value: unknown): boolean {
  return isObject(value) && isText(value.id) && isText(value.sku) && isText(value.name) && isText(value.note)
    && (value.variant === null || isText(value.variant)) && isAmount(value.price) && isAmount(value.originalPrice)
    && Number.isInteger(value.qty) && (value.qty as number) > 0
    && (value.discount === null || (isOff(value.discount) && isText((value.discount as Record<string, unknown>).reason)))
}

function isPayment(value: unknown): boolean {
  return isObject(value) && (PAY_METHODS as readonly unknown[]).includes(value.type) && isAmount(value.amount)
    && (value.tendered === undefined || isAmount(value.tendered)) && (value.surcharge === undefined || isAmount(value.surcharge))
}

function isSale(value: unknown): value is OpenSale {
  return isObject(value) && Array.isArray(value.lines) && value.lines.every(isLine)
    && (value.orderDiscount === null || (isOff(value.orderDiscount) && isText((value.orderDiscount as Record<string, unknown>).reason)))
    && (value.coupon === null || (isOff(value.coupon) && isText((value.coupon as Record<string, unknown>).code)))
    && (value.customerId === null || typeof value.customerId === 'number')
    && Array.isArray(value.payments) && value.payments.every(isPayment) && (value.tipPct === undefined || isAmount(value.tipPct))
}

/** The desks of each account, by account id. */
export function isDesks(value: unknown): value is Record<string, RegisterDesk> {
  return isObject(value) && Object.values(value).every((desk) => isObject(desk) && isText(desk.locationId) && isSale(desk.open)
    && Array.isArray(desk.parked) && desk.parked.every((p: unknown) => isObject(p) && isText(p.id) && isText(p.name)
      && isText(p.at) && !Number.isNaN(Date.parse(p.at)) && isText(p.locationId) && isSale(p.sale)
      && (p.short === undefined || (isObject(p.short) && Object.values(p.short).every(isAmount)))))
}
