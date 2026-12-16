// Sample tickets for the Service inbox. The live account has none ("No tickets found"); these follow
// the row layout recorded in docs/rebuild/service-tickets/AUDIT.md (subject with an unread dot, the
// contact, a one-line snippet, a short date and a status chip). Fictional: seed.ts people, Scooter
// Village's products.
import { SAMPLE_TODAY, SAMPLE_USER, ago, person } from '../../../kit/seed'

export const STATUSES = ['New', 'Open', 'Pending', 'On Hold', 'Closed'] as const
export const PRIORITIES = ['Low', 'Medium', 'High'] as const
export const CHANNELS = ['Email', 'Webstore', 'Inbound Call', 'Walk In'] as const
export const GROUPS = ['General'] as const
export const TYPES = ['Customer Request', 'Technical Support', 'Service Request', 'Pricing', 'Payment', 'Product Enquiry', 'Incident']
/** The account's ticket tags: none yet. */
export const TAGS: string[] = []

export type TicketStatus = (typeof STATUSES)[number]
export type TicketPriority = (typeof PRIORITIES)[number]
export type TicketChannel = (typeof CHANNELS)[number]

/** The status tabs above the list, in live order. */
export const STATUS_TABS = [{ key: 'all', label: 'All' }, ...STATUSES.map((status) => ({ key: status, label: status }))]

/** The inbox menu: the views under All Inboxes, then the Spam and Trash folders. */
export const VIEWS = ['All Tickets', 'My Tickets', 'High Priority Tickets'] as const
export type View = (typeof VIEWS)[number]
export type Inbox = 'all' | 'spam' | 'trash'

export const CREATED = ['Any time', 'Today', 'Last 7 days', 'Last 30 days', 'Custom range'] as const
export const READ = ['Any', 'Unread', 'Read'] as const

export interface TicketRow {
  id: number
  subject: string
  contact: string
  snippet: string
  status: TicketStatus
  priority: TicketPriority
  channel: TicketChannel
  type: string
  agent: string
  group: string
  unread: boolean
  created: Date
  updated: Date
}

const otherAgent = person(11).name
const ticket = (
  id: number, who: number, subject: string, snippet: string, status: TicketStatus, priority: TicketPriority,
  channel: TicketChannel, type: string, agent: string, unread: boolean, days: number, minutes: number,
): TicketRow => ({
  id, subject, contact: person(who).name, snippet, status, priority, channel, type, agent, group: 'General', unread,
  created: ago(days + 1, minutes), updated: ago(days, minutes),
})

export const ticketRows: TicketRow[] = [
  ticket(2418, 0, 'Scooter will not hold a charge', 'Since last week my Glide 350 drops to 20% overnight, even when it is switched off.', 'New', 'High', 'Email', 'Technical Support', '', true, 0, 25),
  ticket(2417, 1, 'Where is my order #10482?', 'I ordered a helmet and a light set on Friday and the tracking has not moved since.', 'New', 'Medium', 'Webstore', 'Customer Request', '', true, 0, 70),
  ticket(2415, 2, 'Brakes squeal on my Commuter Max', 'The rear brake started squealing after the rain. Is this something you can look at?', 'Open', 'Medium', 'Inbound Call', 'Service Request', SAMPLE_USER.name, false, 1, 40),
  ticket(2412, 3, 'Return a helmet, wrong size', 'The Halocap Urban helmet in medium is too tight. Can I swap it for a large?', 'Open', 'Low', 'Email', 'Customer Request', SAMPLE_USER.name, true, 1, 300),
  ticket(2409, 4, 'Booking a service for my e-bike', 'Came in to ask about a first service for the Metro Step-Through. Waiting on a date.', 'Pending', 'Low', 'Walk In', 'Service Request', otherAgent, false, 2, 90),
  ticket(2406, 5, 'Charger stopped working', 'The charger light stays red and the scooter does not charge. It is four months old.', 'Open', 'High', 'Email', 'Incident', otherAgent, false, 3, 15),
  ticket(2401, 6, 'Folding latch feels loose', 'The latch on my City Lite rattles when I ride. Waiting for the part to arrive.', 'On Hold', 'Medium', 'Webstore', 'Technical Support', SAMPLE_USER.name, false, 5, 200),
  ticket(2398, 7, 'Thanks for the quick repair', 'Picked up the Trail 500 today and it rides like new. Thank you all.', 'Closed', 'Low', 'Email', 'Customer Request', otherAgent, false, 8, 60),
]

export const AGENTS = [SAMPLE_USER.name, otherAgent]
export const CONTACTS = [...new Set(ticketRows.map((row) => row.contact))].sort()

export interface TicketFilters {
  status: TicketStatus[]
  priority: TicketPriority[]
  channel: TicketChannel[]
  type: string[]
  tags: string[]
  agent: string | null
  contact: string | null
  group: string[]
  created: (typeof CREATED)[number]
  read: (typeof READ)[number]
}

export function emptyFilters(): TicketFilters {
  return { status: [], priority: [], channel: [], type: [], tags: [], agent: null, contact: null, group: [], created: 'Any time', read: 'Any' }
}

/** How many filters are set, for the Filters button's count. */
export function appliedCount(f: TicketFilters): number {
  const lists = [f.status, f.priority, f.channel, f.type, f.tags, f.group].filter((list) => list.length).length
  return lists + (f.agent ? 1 : 0) + (f.contact ? 1 : 0) + (f.created === 'Any time' ? 0 : 1) + (f.read === 'Any' ? 0 : 1)
}

export const sameFilters = (a: TicketFilters, b: TicketFilters) => JSON.stringify(a) === JSON.stringify(b)

const DAY = 86_400_000
const CREATED_WITHIN: Partial<Record<TicketFilters['created'], number>> = { Today: 1, 'Last 7 days': 7, 'Last 30 days': 30 }

export function matchesFilters(row: TicketRow, f: TicketFilters): boolean {
  const within = CREATED_WITHIN[f.created]
  return (
    (!f.status.length || f.status.includes(row.status)) &&
    (!f.priority.length || f.priority.includes(row.priority)) &&
    (!f.channel.length || f.channel.includes(row.channel)) &&
    (!f.type.length || f.type.includes(row.type)) &&
    !f.tags.length &&
    (!f.agent || row.agent === f.agent) &&
    (!f.contact || row.contact === f.contact) &&
    (!f.group.length || f.group.includes(row.group)) &&
    (!within || SAMPLE_TODAY.getTime() - row.created.getTime() < within * DAY) &&
    (f.read === 'Any' || (f.read === 'Unread') === row.unread)
  )
}

export function inView(row: TicketRow, view: View): boolean {
  if (view === 'My Tickets') return row.agent === SAMPLE_USER.name
  if (view === 'High Priority Tickets') return row.priority === 'High'
  return true
}

export function matchesSearch(row: TicketRow, query: string): boolean {
  const q = query.trim().toLowerCase()
  return !q || [row.subject, row.contact, row.snippet, String(row.id)].some((text) => text.toLowerCase().includes(q))
}

const SHORT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
const TIME = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })

/** The list's short date: a time today, "Yesterday", then "Dec 12". */
export function listDate(d: Date): string {
  const days = Math.floor((new Date(SAMPLE_TODAY).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / DAY)
  if (days <= 0) return TIME.format(d)
  if (days === 1) return 'Yesterday'
  return SHORT.format(d)
}
