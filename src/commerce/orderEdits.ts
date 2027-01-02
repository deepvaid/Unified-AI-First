// What the merchant changed on a store order: cancelled it, corrected an address,
// tagged it, wrote a note. A store order is rebuilt from its checkout on every
// start, so these are kept in the browser beside the fulfillment's progress and put
// back on it. Pure rules: no Vue, no Pinia, no `@/` imports, so `npm run test:commerce`
// runs them in Node.

import { addressProblems } from '../storefront/addressRules.ts'
import { localDateKey } from '../utils/localDate.ts'

export interface EditedAddress {
  name: string
  line1: string
  city: string
  region: string
  postalCode: string
  country: string
}

/** What stops an order's address from being saved, by field: the checkout's own rule, and the name and country it is for. */
export function orderAddressProblems(address: EditedAddress): Partial<Record<keyof EditedAddress, string>> {
  return {
    ...addressProblems(address),
    ...(address.name.trim() ? {} : { name: 'Enter a name.' }),
    ...(address.country.trim() ? {} : { country: 'Enter a country.' }),
  }
}

/** A line on the order's timeline. */
export interface OrderEntry {
  kind: 'note' | 'event'
  text: string
  /** ISO date and time. */
  at: string
}

export interface OrderEdits {
  cancelled?: true
  /** Let go though it went over the company's credit. */
  released?: { by: string; at: string }
  shippingAddress?: EditedAddress
  billingAddress?: EditedAddress
  tags?: string[]
  entries: OrderEntry[]
}

/** The order's edits with one more change, and the line it left on the timeline. */
export function withEdit(edits: OrderEdits | undefined, change: Omit<Partial<OrderEdits>, 'entries'>, entry?: OrderEntry): OrderEdits {
  const entries = edits?.entries ?? []
  return { ...edits, ...change, entries: entry ? [...entries, { kind: entry.kind, text: entry.text, at: entry.at }] : entries }
}

interface TimelineLine {
  id: number
  kind: 'note' | 'event'
  text: string
  date: string
  /** When it was added, for a line added after the order was placed. */
  at?: string
}

/** A timeline with the kept entries it lacks, in the order things happened. Lines already on it keep their ids. */
export function withEntries<T extends TimelineLine>(timeline: readonly T[], entries: readonly OrderEntry[]): (T | TimelineLine)[] {
  let id = timeline.reduce((max, line) => Math.max(max, line.id), 0)
  const missing = entries
    .filter((entry) => !timeline.some((line) => line.at === entry.at && line.text === entry.text))
    .map((entry): TimelineLine => ({ id: ++id, kind: entry.kind, text: entry.text, date: localDateKey(new Date(entry.at)), at: entry.at }))
  return [...timeline, ...missing].sort((a, b) => (a.at ?? '').localeCompare(b.at ?? ''))
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

function isAddress(value: unknown): value is EditedAddress {
  return isObject(value) && ['name', 'line1', 'city', 'region', 'postalCode', 'country'].every((key) => typeof value[key] === 'string')
}

function isEntry(value: unknown): value is OrderEntry {
  return isObject(value) && (value.kind === 'note' || value.kind === 'event') && typeof value.text === 'string' && typeof value.at === 'string'
}

function isOrderEdits(value: unknown): value is OrderEdits {
  return isObject(value)
    && (value.cancelled === undefined || value.cancelled === true)
    && (value.shippingAddress === undefined || isAddress(value.shippingAddress))
    && (value.billingAddress === undefined || isAddress(value.billingAddress))
    && (value.tags === undefined || (Array.isArray(value.tags) && value.tags.every((tag) => typeof tag === 'string')))
    && Array.isArray(value.entries) && value.entries.every(isEntry)
}

/** The saved edits of store orders, by `<account>:<order id>`. */
export function isOrderEditsMap(value: unknown): value is Record<string, OrderEdits> {
  return isObject(value) && Object.values(value).every(isOrderEdits)
}
