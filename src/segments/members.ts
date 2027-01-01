// Who is in a segment or a list of the demo company. Its segments and lists came with a size and nobody in them; an export
// or a tag needs the people. Everyone here fits what the segment asks for, as far as a contact shows it, the ones who spent
// most first, and there are never more than the segment says it holds. An account someone signed up for is counted contact
// by contact instead (ownCount.ts). Pure — tests/segments/members.test.ts.

import { amountFits, contactsInOwnSegment, dayFits, fits, numberIn, whoFits, type Meets, type OwnContact } from './ownCount.ts'
import type { Segment, SegmentBuilderModel } from './model.ts'

/** What the contacts page shows of a contact of the demo company. */
export interface DemoContact {
  id: number
  firstName: string
  lastName: string
  email: string
  phone: string
  company: string | null
  location: string
  status: string
  score: number
  tags: string[]
  /** Spent in all, and in how many orders. */
  revenue: string
  orders: number
  createdAt: string
  lastActive: string
}
type Order = OwnContact['orders'][number]
interface Member extends OwnContact { id: number; status: string; score: number; spent: number }

const DAY = 86_400_000
/** Written once for each day: there are 54,000 contacts, and a few thousand days. In UTC, as the times are made from plain days read that way. */
const days = new Map<number, string>()
function dayOf(time: number): string {
  const day = Math.floor(time / DAY)
  const written = days.get(day) ?? new Date(day * DAY).toISOString().slice(0, 10)
  days.set(day, written)
  return written
}

/**
 * The orders behind a contact's count: the real ones of the last weeks (`recent`), and the ones before them, spread over
 * the time from when they joined. Only their number and their sum are on record.
 */
function ordersOf({ orders, revenue, createdAt, lastActive }: DemoContact, recent: Order[], since: string): Order[] {
  const before = orders - recent.length
  if (before <= 0) return recent
  const first = Date.parse(createdAt.slice(0, 10))
  const last = Math.max(first, Math.min(Date.parse(lastActive), Date.parse(since) - DAY))
  const each = Math.max(0, Number(revenue) - recent.reduce((sum, { total }) => sum + total, 0)) / before
  return [...Array.from({ length: before }, (_, i) => ({ date: dayOf(first + ((last - first) * (i + 1)) / before), total: each })), ...recent]
}

const has = (contact: OwnContact, ...tags: string[]): boolean => tags.some((tag) => contact.tags?.includes(tag))

/** What stands for a condition a contact does not show: the emails they opened, the list they are on. */
const shows: Meets = (c, contact, today) => {
  const { status, score, spent } = contact as Member
  const isActive = dayFits(c.recency === 'At Anytime' ? 'At Anytime' : c.recency, contact.lastActive ?? contact.createdAt, c.recencyValue, c.recencyValueTo, today)
  if (c.category === 'Campaign Activity') {
    // Sent, and never received: it bounced.
    if (c.field === 'Received Emails' && c.frequency === 'Nothing') return status === 'Bounced'
    if (/^Was Sent/.test(c.field)) return true
    return c.frequency === 'Nothing' ? !isActive : isActive
  }
  if (c.category === 'Site Visits') return isActive
  // What they spent in all is on record; it is not added up from orders that are spread over the years.
  if (c.field === 'Lifetime Value') return amountFits(c.monetaryOperator, spent, numberIn(c.monetaryValue))
  if (c.field === 'Converted Campaigns' || c.field === 'Received Coupon') return contact.orders.length > 0
  if (c.field === 'Opted-in from forms') return has(contact, 'Referral')
  if (c.field === 'Lists') {
    if (c.subscriptionStatus === 'Never Subscribed To' || c.subscriptionStatus === 'Unsubscribed From') return status !== 'Subscribed'
    return /\bvip\b/i.test(c.listName) ? has(contact, 'VIP') : c.subscriptionType !== 'SMS' || !!contact.phone
  }
  if (c.field === 'RFM Group') {
    if (c.operator === 'Champions') return spent >= 1000 && has(contact, 'VIP')
    return c.operator === 'Loyal' ? has(contact, 'VIP', 'Loyal', 'Loyalty') : c.operator === 'Potential Loyalist' ? contact.orders.length > 1 : contact.orders.length > 0 && !dayFits('In The Past', contact.lastActive ?? '', '90', '', today)
  }
  if (c.field === 'Engagement Level') {
    const least = { 'Most Engaged': 80, 'Highly Engaged': 60, Engaged: 40, 'Lightly Engaged': 20 }[c.operator]
    return least === undefined ? score < 20 : score >= least
  }
  return fits(c, contact, today)
}

/**
 * The demo company's contacts with what is on record about each. `recent`: the orders of the last weeks by email, from `since` on.
 * `tagsOf`: the tags they came with, since a list does not change with a tag that is put on or taken off.
 */
export function demoMembers(contacts: readonly DemoContact[], recent: ReadonlyMap<string, Order[]>, since: string, tagsOf: (contact: DemoContact) => string[] = ({ tags }) => tags): Member[] {
  return contacts.map((contact) => ({
    id: contact.id, email: contact.email, firstName: contact.firstName, lastName: contact.lastName, phone: contact.phone, company: contact.company ?? undefined,
    location: contact.location, createdAt: contact.createdAt.slice(0, 10), lastActive: contact.lastActive.slice(0, 10), tags: tagsOf(contact),
    subscribed: contact.status === 'Subscribed', status: contact.status, score: contact.score, spent: Number(contact.revenue),
    orders: ordersOf(contact, recent.get(contact.email.toLowerCase()) ?? [], since),
  }))
}

const bestFirst = (a: Member, b: Member) => b.spent - a.spent || a.id - b.id

/**
 * The contacts of a segment, by their number: as many as it says it holds, or everyone who fits when that is fewer. One the
 * account keeps (`id`) also holds those who have unsubscribed or bounced since, after the others, when its size says so.
 */
export function segmentMembers(segment: Pick<Segment, 'matchLogic' | 'rules' | 'nextGen' | 'count'> & { id?: number }, members: readonly Member[], today: string): number[] {
  const { nextGen, count, id } = segment
  const who = (nextGenOf = nextGen) => (contactsInOwnSegment({ ...segment, nextGen: nextGenOf }, members as Member[], today, shows) as Member[]).sort(bestFirst)
  const subscribed = who()
  const others = id !== undefined && nextGen && subscribed.length < count ? who({ ...nextGen, includeAllActive: true }).filter((m) => !m.subscribed) : []
  return [...subscribed, ...others].slice(0, count).map((m) => m.id)
}

/** Everyone who fits a description, subscribed or not, the ones who spent most first: "everyone who spent over $2,000". */
export const fitting = (model: SegmentBuilderModel, members: readonly Member[], today: string): number[] =>
  (whoFits(model, members as Member[], today, shows) as Member[]).sort(bestFirst).map(({ id }) => id)

/**
 * The contacts of a list, which is whoever was put on it: by what the list is for, as far as a contact shows it. `sure`: those
 * who are known to be on it, such as the shoppers of the store a list is for.
 */
export function listMembers(list: { id: number; name: string; type?: string; count: number }, members: readonly Member[], today: string, sure: ReadonlySet<number> = new Set()): number[] {
  const { name, type, count } = list
  const isOn = (m: Member): boolean =>
    type === 'Suppressed' ? !m.subscribed
      : !m.subscribed ? false
        : /\bvip\b/i.test(name) ? has(m, 'VIP')
          : /\bwin-?back\b|\blapsed\b/i.test(name) ? m.orders.length > 0 && !dayFits('In The Past', m.lastActive ?? '', '90', '', today)
            : /\btrade\b/i.test(name) ? !!m.company
              : /\b(?:customers|buyers)\b/i.test(name) ? m.orders.length > 0
                : /\bsms\b/i.test(name) ? !!m.phone : true
  const known = members.filter(({ id }) => sure.has(id)).map(({ id }) => id)
  const on = members.filter((m) => !sure.has(m.id) && isOn(m))
  if (known.length + on.length <= count) return [...known, ...on.map(({ id }) => id)]
  // A steady pick, another one for each list.
  const place = (m: Member) => (m.id * 7919 + list.id * 104_729) % 999_983
  return [...known, ...on.sort(/\bvip\b/i.test(name) ? bestFirst : (a, b) => place(a) - place(b)).map(({ id }) => id)].slice(0, count)
}
