// Contact detail's sample data: the contact comes from All Contacts' rows (read-only); what the
// dashboard shows about them is worked out from their place in that list, so the same contact
// reads the same on every load. Fictional (kit/seed.ts); never a UAT value.
import { ago, liveDateTime } from '../../../../kit/seed'
import { TOP_CONTACTS, contactRows, type ContactRow } from '../data'

export interface ContactOrder {
  id: number
  number: number
  total: string
  status: string
  store: string
  placedAt: string
}

export interface ContactDetail {
  row: ContactRow
  uid: string
  createdOn: string
  orders: ContactOrder[]
  lifetimeValue: string
  rfmGroup: string
  engagementLevel: string
  doNotEmail: boolean
  doNotSms: boolean
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
// The eRFM report's own group and engagement names.
const RFM_GROUPS = ['Loyal', 'Champions', 'Recent', 'Need Attention', 'Inactive']
const ENGAGEMENT = ['Not Engaged', 'Lightly Engaged', 'Engaged', 'Highly Engaged', 'Most Engaged']
const ORDER_COUNTS = [2, 1, 0, 3]
/**
 * The best customers' orders (the first TOP_CONTACTS rows): what each paid, newest first, in the
 * shop's own prices, so their contact pages and the dashboard's Contact Search read as real customers.
 */
const TOP_ORDERS: number[][] = [
  [2399, 449, 129.99, 89.99, 1499, 59.95, 349, 199.99, 89.99],
  [1499, 1199, 249.5, 79.99, 449, 129.99, 59.95],
  [2399, 349, 89.99, 1299, 199.99, 49.95],
  [1199, 699, 449, 89.99, 129.99, 59.95],
  [1499, 249.5, 129.99, 349, 79.99],
  [699, 449, 199.99, 89.99],
  [449, 349, 129.99, 59.95],
]
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

/** A ULID-shaped id, the way live shows a contact's UID. */
function uidOf(id: number): string {
  let seed = id
  let out = '01'
  while (out.length < 26) {
    seed = (seed * 48271) % 2147483647
    out += CROCKFORD[seed % 32]
  }
  return out
}

/** "Dec 14, 2026 at 03:54 PM" → "14 December 2026", live's Customer Created format. */
function longDate(liveDate: string): string {
  const [, mon, day, year] = liveDate.match(/^(\w{3}) (\d{2}), (\d{4})/) ?? []
  const month = MONTHS.find((m) => m.startsWith(mon ?? '')) ?? ''
  return `${Number(day)} ${month} ${year}`
}

const dollars = (amount: number) => `$${amount.toFixed(2)}`

/** The contact with this id, or the first contact for an id the list does not hold. */
export function contactDetail(id: number): ContactDetail {
  const found = contactRows.findIndex((row) => row.id === id)
  const index = found === -1 ? 0 : found
  const row = contactRows[index]!
  const top = index < TOP_CONTACTS
  const amounts = top
    ? TOP_ORDERS[index]!
    : Array.from({ length: ORDER_COUNTS[index % ORDER_COUNTS.length]! }, (_, k) => 160 - ((index + k) % 4) * 12.5)
  const orders = amounts.map((amount, k) => ({
    id: top ? 4000 + index * 12 + k : 5000 + index * 4 + k,
    number: top ? 980 - index * 12 - k : 929 - index * 4 - k,
    total: dollars(amount),
    status: 'completed',
    store: 'scootervillage.maropost.store',
    // A best customer has bought every month or two for the past year.
    placedAt: liveDateTime(top ? ago(index * 2 + 1 + k * 41, k * 53) : ago(index * 1.3 + 1, k * 1)),
  }))
  return {
    row,
    uid: uidOf(row.id),
    createdOn: longDate(row.createdAt),
    orders,
    lifetimeValue: amounts.reduce((sum, amount) => sum + amount, 0).toFixed(1),
    rfmGroup: top ? (index < 3 ? 'Champions' : 'Loyal') : RFM_GROUPS[index % RFM_GROUPS.length]!,
    engagementLevel: top ? (index < 4 ? 'Most Engaged' : 'Highly Engaged') : ENGAGEMENT[(index * 3) % ENGAGEMENT.length]!,
    doNotEmail: !top && index % 3 === 1,
    doNotSms: !top && index % 2 === 0,
  }
}

/** The account's averages the Lifetime Value and Number of Orders tiles compare with. */
export const AVERAGE_LIFETIME_VALUE = '598.91'
export const AVERAGE_ORDERS = 1

/** The account's one tag and one list, as on Contact Tags and Contact Lists. */
export const ACCOUNT_TAGS = ['sample.tag@example.com']
export const ACCOUNT_LISTS = ['Newsletter']

/** "View data for" in the engagement filters: only live's default was seen. */
export const ENGAGEMENT_RANGES = ['Last 7 days']
export const ENGAGEMENT_TYPES = ['Marketing', 'Commerce', 'Service']
