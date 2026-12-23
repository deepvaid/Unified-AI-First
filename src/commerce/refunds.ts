// A refund as an order keeps it, and the reasons a shop's team picks from when it gives one.
// The report made from them is in refundReport.ts; how much may go back is in orderRules.ts.
// Pure rules: no Vue, no Pinia, no `@/` imports, so `npm run test:commerce` runs them in Node.

/** One refund on an order. */
export interface OrderRefund {
  /** When: an ISO date and time, or the day (yyyy-mm-dd) for a sample web order. */
  at: string
  /** What was given back, in the order's currency. */
  amount: string
  reason?: string
  /** Who gave it: a register's staff id, or a name. */
  by?: string
  /** The store it was given at, for a refund at a register. Absent: where the sale was made. */
  locationId?: string
  /** Units that came back, line by line. Absent: only money was given back. */
  units?: number[]
  /** Whether those units went back into stock. Absent: nobody said. */
  restocked?: boolean
}

export interface RefundReason {
  label: string
  /** An item brought back for this reason can usually be sold again. The register starts from it. */
  restock: boolean
}

export const DEFAULT_REFUND_REASONS: readonly RefundReason[] = [
  { label: 'Wrong size or fit', restock: true },
  { label: 'Changed mind', restock: true },
  { label: 'Faulty or damaged', restock: false },
  { label: 'Not as described', restock: true },
  { label: 'Wrong item', restock: true },
  { label: 'Late delivery', restock: true },
  { label: 'Other', restock: true },
]

/** What stops a list of reasons from being saved, by row: one message at most for each. */
export function reasonProblems(reasons: readonly RefundReason[]): (string | undefined)[] {
  const names = reasons.map((reason) => reason.label.trim().toLowerCase())
  return names.map((name, i) => (!name ? 'Enter a reason' : names.indexOf(name) < i ? 'This reason is already in the list' : undefined))
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const maybe = (value: unknown, type: 'string' | 'boolean'): boolean => value === undefined || typeof value === type

/** Checks a refund the browser kept. */
export function isOrderRefund(value: unknown): value is OrderRefund {
  return isObject(value) && typeof value.at === 'string' && typeof value.amount === 'string'
    && maybe(value.reason, 'string') && maybe(value.by, 'string') && maybe(value.locationId, 'string') && maybe(value.restocked, 'boolean')
    && (value.units === undefined || (Array.isArray(value.units) && value.units.every((units) => typeof units === 'number')))
}

/** Checks the reasons the browser kept, by account id. An account's list is never empty. */
export function isReasonsByAccount(value: unknown): value is Record<string, RefundReason[]> {
  return isObject(value) && Object.values(value).every((list) => Array.isArray(list) && list.length > 0
    && list.every((reason) => isObject(reason) && typeof reason.label === 'string' && typeof reason.restock === 'boolean')
    && !reasonProblems(list as RefundReason[]).some(Boolean))
}
