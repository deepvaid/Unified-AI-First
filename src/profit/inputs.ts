// What a merchant tells the Profit report that no order can: the business's monthly running costs, its
// tax rate, what an order really costs to send, and whether its accounting software is connected (which
// fills the first two). Kept per account in the browser. Pure: the storage is passed in, so node:test
// runs this (tests/profit/).

export const OPERATING_BUCKETS = [
  { key: 'rent', label: 'Rent and utilities', example: '4,000–8,000' },
  { key: 'wages', label: 'Staff wages', example: '15,000–30,000' },
  { key: 'ownerPay', label: 'Owner’s pay', example: '5,000–10,000' },
  { key: 'software', label: 'Software and subscriptions', example: '1,000–3,000' },
  { key: 'loanInterest', label: 'Loan interest', example: '0–2,000' },
  { key: 'other', label: 'Everything else', example: '2,000–5,000' },
] as const

export type BucketKey = (typeof OPERATING_BUCKETS)[number]['key']
export type OperatingCosts = Record<BucketKey, number>

export const ACCOUNTING_PROVIDERS = [
  { id: 'xero', name: 'Xero' },
  { id: 'quickbooks', name: 'QuickBooks' },
  { id: 'myob', name: 'MYOB' },
] as const

export type AccountingProvider = (typeof ACCOUNTING_PROVIDERS)[number]['id']

export interface ProfitInputs {
  /** Dollars a month per bucket, or null until the merchant has saved them. */
  operating: OperatingCosts | null
  /** Tax on profit, in percent, or null until given. */
  taxRatePct: number | null
  /** What one web order costs to send, in dollars, or null while the report's own estimate stands. */
  shippingCostPerOrder: number | null
  /** The accounting software the operating costs and tax rate came from, or null when typed in. */
  accounting: AccountingProvider | null
}

export const emptyInputs = (): ProfitInputs => ({ operating: null, taxRatePct: null, shippingCostPerOrder: null, accounting: null })

/** "Fill sample figures", and what a connected accounting package brings in. */
export const SAMPLE_OPERATING: OperatingCosts = { rent: 9_000, wages: 38_000, ownerPay: 12_000, software: 2_400, loanInterest: 1_100, other: 4_500 }
export const SAMPLE_TAX_RATE = 25

/**
 * What the report starts from in a browser that has kept nothing: the demo shop's running costs and tax
 * rate, as if the merchant had typed them in, so break-even and net income show on a first visit.
 */
export const startingInputs = (): ProfitInputs => ({ ...emptyInputs(), operating: { ...SAMPLE_OPERATING }, taxRatePct: SAMPLE_TAX_RATE })

/** No bucket is this large, and a typo with three extra noughts should not be kept. */
export const MAX_MONTHLY_COST = 10_000_000

export const accountingName = (id: AccountingProvider): string => ACCOUNTING_PROVIDERS.find((provider) => provider.id === id)!.name

export function operatingTotal(operating: OperatingCosts): number {
  return OPERATING_BUCKETS.reduce((sum, bucket) => sum + operating[bucket.key], 0)
}

// ── Clearing and replacing what was given ────────────────────────────────────

/** Whose the figures are: the merchant's own, once they differ from the sample ones a first visit starts from. */
const ownCosts = ({ operating }: ProfitInputs) => !!operating && OPERATING_BUCKETS.some((bucket) => operating[bucket.key] !== SAMPLE_OPERATING[bucket.key])
const ownTaxRate = ({ taxRatePct }: ProfitInputs) => taxRatePct !== null && taxRatePct !== SAMPLE_TAX_RATE

/** "Clear" under Monthly operating costs: those only. The tax rate and the shipping cost are not under that heading. */
export const clearOperating = (inputs: ProfitInputs): ProfitInputs => ({ ...inputs, operating: null, accounting: null })

/** The sample running costs and tax rate, typed in or from an accounting package. The shipping cost is the merchant's. */
export const withSample = (inputs: ProfitInputs, accounting: AccountingProvider | null = null): ProfitInputs =>
  ({ ...inputs, operating: { ...SAMPLE_OPERATING }, taxRatePct: SAMPLE_TAX_RATE, accounting })

/** What the merchant gave that the sample figures would replace ("operating costs and tax rate"), or '' when nothing is lost. */
export function replacedBySample(inputs: ProfitInputs, unsavedCosts = false): string {
  return [ownCosts(inputs) || unsavedCosts ? 'operating costs' : '', ownTaxRate(inputs) ? 'tax rate' : ''].filter(Boolean).join(' and ')
}

// ── The costs form, before it is saved ───────────────────────────────────────

/** Each bucket's field as typed. */
export type CostsDraft = Record<BucketKey, string>

/** The fields for what is saved: blank before anything has been. */
export const draftOf = (saved: OperatingCosts | null): CostsDraft =>
  Object.fromEntries(OPERATING_BUCKETS.map((bucket) => [bucket.key, saved ? String(saved[bucket.key]) : ''])) as CostsDraft

/** "4,000", "$4000" and "4000.50" are all amounts; a blank field is nothing spent. Null when it is not an amount. */
export function costOf(typed: string): number | null {
  const tidy = typed.replace(/[\s,$]/g, '')
  if (!tidy) return 0
  if (!/^\d+(\.\d{1,2})?$/.test(tidy)) return null
  const amount = Number(tidy)
  return amount <= MAX_MONTHLY_COST ? amount : null
}

/** Whether the fields hold something that saving would change. "9,000" over a saved 9000 is no change. */
export const draftChanged = (draft: CostsDraft, saved: OperatingCosts | null): boolean =>
  OPERATING_BUCKETS.some(({ key }) => (saved ? costOf(draft[key]) !== saved[key] : draft[key].trim() !== ''))

// ── What the browser keeps ───────────────────────────────────────────────────

export type InputStorage = Pick<Storage, 'getItem' | 'setItem'>

export const PROFIT_STORAGE_PREFIX = 'mp.profit.v1'
export const profitStorageKey = (accountId: string): string => `${PROFIT_STORAGE_PREFIX}:${accountId}`

const isAmount = (value: unknown, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max

function readOperating(value: unknown): OperatingCosts | null {
  if (!value || typeof value !== 'object') return null
  const given = value as Record<string, unknown>
  const costs = {} as OperatingCosts
  for (const bucket of OPERATING_BUCKETS) {
    const amount = given[bucket.key]
    if (!isAmount(amount, MAX_MONTHLY_COST)) return null
    costs[bucket.key] = amount
  }
  return costs
}

/**
 * The saved inputs, each checked again: storage can hold an older shape or be edited by hand. Nothing
 * readable saved is a first visit, which starts from startingInputs(); a clear is saved, so it stays.
 */
export function readInputs(storage: InputStorage | null | undefined, accountId: string): ProfitInputs {
  try {
    const raw = storage?.getItem(profitStorageKey(accountId))
    if (!raw) return startingInputs()
    const saved = JSON.parse(raw) as Partial<Record<keyof ProfitInputs, unknown>> | null
    if (!saved || typeof saved !== 'object') return startingInputs()
    return {
      operating: readOperating(saved.operating),
      taxRatePct: isAmount(saved.taxRatePct, 100) ? saved.taxRatePct : null,
      shippingCostPerOrder: isAmount(saved.shippingCostPerOrder, 1_000) ? saved.shippingCostPerOrder : null,
      accounting: ACCOUNTING_PROVIDERS.some((provider) => provider.id === saved.accounting) ? (saved.accounting as AccountingProvider) : null,
    }
  } catch {
    return startingInputs()
  }
}

/** Keeps the inputs, cleared ones too. A browser that blocks storage loses them on reload. */
export function writeInputs(storage: InputStorage | null | undefined, accountId: string, inputs: ProfitInputs): void {
  try {
    storage?.setItem(profitStorageKey(accountId), JSON.stringify(inputs))
  } catch {
    // Blocked or full: the inputs live in memory for this page.
  }
}
