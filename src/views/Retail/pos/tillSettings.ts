/**
 * How a store takes money and hands over receipts: what Retail › Payments, Retail › Receipts and the
 * register's own Settings are set to, as the browser keeps it. Pure (tests/pos/tillSettings.test.ts).
 */
import { isCardPayment } from './tillCharges.ts'
import { PAY_METHODS } from './splitPayment.ts'
import type { PayMethod } from './splitPayment.ts'

/** How the register takes money. */
export interface PaymentsSettings {
  provider: 'maropost_payments' | 'stripe' | 'adyen'
  tapToPayEnabled: boolean
  surchargeEnabled: boolean
  surchargePct: number
  tippingEnabled: boolean
  tipPresets: number[]
  offlinePaymentsEnabled: boolean
  cashRoundingEnabled: boolean
}

/** How receipts reach the shopper. What's printed on them lives in receipt templates. */
export interface ReceiptSettings {
  defaultDelivery: 'print' | 'email' | 'both' | 'ask'
  emailSubject: string
  giftReceiptsEnabled: boolean
}

/** Set at the register itself. Tap to Pay is in the payment settings, which both screens change. */
export interface TillSettings {
  printReceipt: boolean
  emailReceipt: boolean
  tenders: Record<'card' | 'cash' | 'gift_card' | 'split', boolean>
}

export interface RetailSettings {
  payments: PaymentsSettings
  receipts: ReceiptSettings
  till: TillSettings
  /** Ids of the registers that were deactivated. */
  registersOff: string[]
}

export const PROVIDERS: { value: PaymentsSettings['provider']; title: string }[] = [
  { value: 'maropost_payments', title: 'Maropay' },
  { value: 'stripe', title: 'Stripe Terminal' },
  { value: 'adyen', title: 'Adyen' },
]

export const defaultRetailSettings = (): RetailSettings => ({
  payments: {
    provider: 'maropost_payments',
    tapToPayEnabled: true,
    surchargeEnabled: false,
    surchargePct: 1.5,
    tippingEnabled: false,
    tipPresets: [5, 10, 15],
    offlinePaymentsEnabled: true,
    cashRoundingEnabled: true,
  },
  receipts: { defaultDelivery: 'ask', emailSubject: 'Your receipt from {{store}}', giftReceiptsEnabled: true },
  till: { printReceipt: true, emailReceipt: true, tenders: { card: true, cash: true, gift_card: true, split: true } },
  registersOff: [],
})

/** The ways to pay a register offers now. Cash is always one it can fall back on. */
export function waysToPay({ payments, till }: Pick<RetailSettings, 'payments' | 'till'>, offline: boolean): (PayMethod | 'split')[] {
  const cardsOff = offline && !payments.offlinePaymentsEnabled
  const single = PAY_METHODS.filter((t) => (t === 'tap_to_pay' ? payments.tapToPayEnabled : till.tenders[t]) && !(cardsOff && isCardPayment(t)))
  if (!single.length) return ['cash']
  return till.tenders.split ? [...single, 'split'] : single
}

/** A surcharge the merchant may set: more than nothing, and not more than the sale. */
export const isSurcharge = (percent: number): boolean => Number.isFinite(percent) && percent > 0 && percent <= 100

/* ── Reading it back ───────────────────────────────────────────── */

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const flags = (value: Record<string, unknown>, keys: string[]): boolean => keys.every((key) => typeof value[key] === 'boolean')

function isRetailSettings(value: unknown): value is RetailSettings {
  if (!isObject(value)) return false
  const { payments, receipts, till, registersOff } = value
  return isObject(payments) && PROVIDERS.some((p) => p.value === payments.provider)
    && flags(payments, ['tapToPayEnabled', 'surchargeEnabled', 'tippingEnabled', 'offlinePaymentsEnabled', 'cashRoundingEnabled'])
    && isSurcharge(payments.surchargePct as number)
    && Array.isArray(payments.tipPresets) && payments.tipPresets.every((p) => typeof p === 'number' && p > 0 && p <= 100)
    && isObject(receipts) && ['print', 'email', 'both', 'ask'].includes(receipts.defaultDelivery as string)
    && typeof receipts.emailSubject === 'string' && flags(receipts, ['giftReceiptsEnabled'])
    && isObject(till) && flags(till, ['printReceipt', 'emailReceipt']) && isObject(till.tenders) && flags(till.tenders, ['card', 'cash', 'gift_card', 'split'])
    && Array.isArray(registersOff) && registersOff.every((id) => typeof id === 'string')
}

/** The settings of each account, by account id. */
export function isRetailSettingsBook(value: unknown): value is Record<string, RetailSettings> {
  return isObject(value) && Object.values(value).every(isRetailSettings)
}
