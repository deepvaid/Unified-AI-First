/**
 * What the browser keeps of an account's service desk, so a reply, a new ticket or a changed setting is
 * still there after a refresh. Tickets name types, tags and agents, so tickets, saved views and settings
 * sit in one record; drafts have their own, since they change with every key.
 *
 * Of the tickets only what differs from the samples is kept. Sample tickets are dated from today: one
 * that was only read or pinned keeps following today, one that was answered or changed is history and
 * keeps its dates.
 *
 * Pure: `node --test` runs it (`npm run test:service`). Everything read back is checked again: storage can
 * hold an older shape or be edited by hand.
 */
import type { SavedTicketView, Ticket, TicketActivity, TicketFilters, TicketMessage } from '../stores/useTickets.ts'
import { COMPOSER_MODES, type TicketDraft } from './drafts.ts'
import {
  TAG_COLORS, TICKET_CHANNELS, TICKET_PRIORITIES, TICKET_STATUSES,
  type Inbox, type InboxAcknowledgement, type ReplyTemplate, type ServiceAgent, type SupportEmail, type TicketTag, type TicketTypeDef,
} from './model.ts'
import { emptyTicketFilters } from './ticketFilters.ts'

export type ServiceStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export const serviceKey = (accountId: string): string => `mp.service.v1:${accountId}`
export const draftsKey = (accountId: string): string => `mp.service.drafts.v1:${accountId}`

export interface KeptDesk {
  /** Tickets made here, and sample tickets that changed. */
  tickets: Ticket[]
  /** Null when nothing readable is kept: the samples then. */
  views: SavedTicketView[] | null
}

export interface ServiceConfig {
  inboxes: Inbox[]
  supportEmails: SupportEmail[]
  replyTemplates: ReplyTemplate[]
  ticketTypes: TicketTypeDef[]
  tags: TicketTag[]
  agents: ServiceAgent[]
}

// ── Checks on what is read back ──────────────────────────────────────────────

type Check = (value: unknown) => boolean
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const text: Check = v => typeof v === 'string'
const number: Check = v => typeof v === 'number' && Number.isFinite(v)
const flag: Check = v => typeof v === 'boolean'
const date: Check = v => typeof v === 'string' && Number.isFinite(Date.parse(v))
const oneOf = (values: readonly unknown[]): Check => v => values.includes(v)
const optional = (check: Check): Check => v => v === undefined || check(v)
const orNull = (check: Check): Check => v => v === null || check(v)
const listOf = (check: Check): Check => v => Array.isArray(v) && v.every(check)
/** Every field of T named, so a field added to a type can't be forgotten here. */
const shape = <T>(fields: { [K in keyof Required<T>]: Check }) =>
  (v: unknown): v is T => isObject(v) && Object.entries<Check>(fields).every(([key, check]) => check(v[key]))

const isMessage = shape<TicketMessage>({
  id: number, author: text, role: oneOf(['customer', 'agent', 'bot', 'note']), action: text, to: optional(text), cc: optional(text),
  bcc: optional(text), attachments: optional(listOf(text)), time: date, body: text, editedAt: optional(date), pinned: optional(flag),
})
const isActivity = shape<TicketActivity>({ id: number, actor: text, time: date, text })
const isTicket = shape<Ticket>({
  id: number, number: text, subject: text, customer: text, customerEmail: text, customerPhone: text,
  status: oneOf(TICKET_STATUSES), priority: oneOf(TICKET_PRIORITIES), channel: oneOf([...TICKET_CHANNELS, '']), type: text,
  assignee: text, group: text, inboxId: text, tags: listOf(text), unread: flag, folder: oneOf(['inbox', 'spam', 'trash']),
  createdAt: date, updatedAt: date, thread: listOf(isMessage), activities: listOf(isActivity), linkedOrderId: orNull(number),
})
const isDraft = shape<TicketDraft>({
  mode: oneOf(COMPOSER_MODES), from: text, to: text, cc: text, bcc: text, body: text, attachments: listOf(text), signature: text,
  waiting: optional(shape({ mode: oneOf(COMPOSER_MODES), body: text, attachments: listOf(text) })),
})

const isAcknowledgement = shape<InboxAcknowledgement>({ enabled: flag, fromEmailId: orNull(text), templateId: orNull(text) })
const SETTINGS: { [K in keyof ServiceConfig]: Check } = {
  inboxes: shape<Inbox>({
    id: text, name: text, description: text, crm: text, assignment: oneOf(['manual', 'round-robin']), slaMinutes: orNull(number),
    signature: text, acknowledgement: isAcknowledgement, createdAt: date,
  }),
  supportEmails: shape<SupportEmail>({ id: text, inboxId: text, name: text, address: text, status: oneOf(['Verified', 'Pending']), isDefault: flag }),
  replyTemplates: shape<ReplyTemplate>({
    id: text, name: text, kind: oneOf(['reply', 'notification']), inboxId: orNull(text), body: text, attachments: listOf(text), updatedAt: date,
  }),
  ticketTypes: shape<TicketTypeDef>({ id: text, name: text, description: text }),
  tags: shape<TicketTag>({ id: text, name: text, color: oneOf(TAG_COLORS), createdAt: date, updatedAt: date }),
  agents: shape<ServiceAgent>({ id: text, name: text, email: text, nickname: text, jobTitle: text, phone: text, userName: optional(text) }),
}
/** The app always has at least one of these. */
const NEVER_EMPTY: (keyof ServiceConfig)[] = ['inboxes', 'agents']

/** A saved filter that can't be read makes the view unreadable: dropping only the filter would widen it. */
function readView(value: unknown): SavedTicketView | null {
  if (!isObject(value) || !text(value.name) || !text(value.inboxId) || !isObject(value.filters)) return null
  const filters: Record<string, unknown> = { ...emptyTicketFilters() }
  for (const [key, fallback] of Object.entries(filters)) {
    const given = value.filters[key]
    if (given === undefined) continue
    if (!(Array.isArray(fallback) ? listOf(text) : text)(given)) return null
    filters[key] = given
  }
  return { name: String(value.name), inboxId: String(value.inboxId), filters: filters as unknown as TicketFilters }
}

// ── The record ───────────────────────────────────────────────────────────────

function readRecord(storage: ServiceStorage | undefined, key: string): Record<string, unknown> {
  try {
    const saved = JSON.parse(storage?.getItem(key) ?? '{}') as unknown
    return isObject(saved) ? saved : {}
  } catch {
    return {}
  }
}

/** False when the browser refused (blocked or full): the caller says so. */
function writeRecord(storage: ServiceStorage | undefined, key: string, value: Record<string, unknown>): boolean {
  if (!storage) return false
  try {
    storage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function readDesk(storage: ServiceStorage | undefined, accountId: string): KeptDesk {
  const { desk } = readRecord(storage, serviceKey(accountId))
  if (!isObject(desk)) return { tickets: [], views: null }
  return {
    tickets: Array.isArray(desk.tickets) ? desk.tickets.filter(isTicket) : [],
    views: Array.isArray(desk.views) ? desk.views.map(readView).filter(v => v !== null) : null,
  }
}

/** The lists that are kept and readable; the samples stand in for any other. */
export function readServiceConfig(storage: ServiceStorage | undefined, accountId: string): Partial<ServiceConfig> {
  const { settings } = readRecord(storage, serviceKey(accountId))
  if (!isObject(settings)) return {}
  return Object.fromEntries((Object.keys(SETTINGS) as (keyof ServiceConfig)[])
    .filter(key => listOf(SETTINGS[key])(settings[key]) && !(NEVER_EMPTY.includes(key) && !(settings[key] as unknown[]).length))
    .map(key => [key, settings[key]]))
}

/**
 * The desk of an account someone signed up for: `start`, then what was made there. What such an account
 * kept before 25 December 2026 has the sample desk in it: the sample rows nobody changed go, and with a
 * sample inbox its addresses.
 */
export function ownConfig(kept: Partial<ServiceConfig>, samples: ServiceConfig, start: ServiceConfig): ServiceConfig {
  const startRows = Object.values(start).flat().map(row => JSON.stringify(row))
  const isSample = new Set(Object.values(samples).flat().map(row => JSON.stringify(row)).filter(row => !startRows.includes(row)))
  const now: ServiceConfig = { ...start, ...kept }
  const own = <T>(rows: T[]): T[] => rows.filter(row => !isSample.has(JSON.stringify(row)))
  const inboxes = own(now.inboxes)
  const there = new Set(inboxes.map(inbox => inbox.id))
  const agents = own(now.agents)
  return {
    inboxes,
    supportEmails: own(now.supportEmails).filter(email => there.has(email.inboxId)),
    replyTemplates: own(now.replyTemplates).map(t => (t.inboxId === null || there.has(t.inboxId) ? t : { ...t, inboxId: null })),
    ticketTypes: now.ticketTypes,
    tags: own(now.tags),
    agents: agents.length ? agents : start.agents,
  }
}

/** Writes one half of the record and leaves the other as it is. */
export function writeService(
  storage: ServiceStorage | undefined, accountId: string, part: { desk: KeptDesk } | { settings: ServiceConfig },
): boolean {
  const key = serviceKey(accountId)
  return writeRecord(storage, key, { ...readRecord(storage, key), ...part })
}

export function readDrafts(storage: ServiceStorage | undefined, accountId: string): Record<number, TicketDraft> {
  return Object.fromEntries(Object.entries(readRecord(storage, draftsKey(accountId))).filter(([, draft]) => isDraft(draft))) as Record<number, TicketDraft>
}

export function writeDrafts(storage: ServiceStorage | undefined, accountId: string, drafts: Record<number, TicketDraft>): boolean {
  return writeRecord(storage, draftsKey(accountId), drafts)
}

/** Back to the sample data. */
export function clearService(storage: ServiceStorage | undefined, accountId: string): void {
  try {
    storage?.removeItem(serviceKey(accountId))
    storage?.removeItem(draftsKey(accountId))
  } catch {
    // Blocked: nothing was kept.
  }
}

// ── Tickets against the samples ──────────────────────────────────────────────

/** The tickets worth keeping: those made here, and samples that are no longer as they came. */
export function changedTickets(tickets: readonly Ticket[], samples: readonly Ticket[]): Ticket[] {
  const asItCame = new Map(samples.map(t => [t.id, JSON.stringify(t)]))
  return tickets.filter(t => JSON.stringify(t) !== asItCame.get(t.id))
}

/** What someone did to a ticket shows in these; opening it or pinning a note does not. */
const workedOn = (t: Ticket): string => JSON.stringify([
  t.subject, t.customer, t.customerEmail, t.customerPhone, t.status, t.priority, t.type, t.assignee, t.tags, t.inboxId, t.folder,
  t.thread.length, t.activities.length, t.thread.some(m => m.editedAt),
])

/**
 * What an account someone signed up for kept before 25 December 2026 can have sample tickets in it that
 * were only opened: those go. Not told by the number alone, which a ticket of its own can have too.
 */
export function withoutOpenedSamples(kept: readonly Ticket[], samples: readonly Ticket[]): Ticket[] {
  const asItCame = new Map(samples.map(t => [t.id, workedOn(t)]))
  return kept.filter(t => workedOn(t) !== asItCame.get(t.id))
}

const datesOf = (t: Ticket): string[] =>
  [t.createdAt, t.updatedAt, ...t.thread.map(m => m.time), ...t.activities.map(a => a.time)]

/** Today's sample with what was kept of it. Its dates are today's while nothing dated has happened on it. */
function followSample(kept: Ticket, sample: Ticket): Ticket {
  const was = datesOf(kept).map(Date.parse)
  const now = datesOf(sample).map(Date.parse)
  const moved = now[0]! - was[0]!
  const onlyMoved = was.length === now.length && was.every((time, i) => now[i]! - time === moved) && !kept.thread.some(m => m.editedAt)
  if (!onlyMoved) return kept
  return {
    ...kept,
    createdAt: sample.createdAt,
    updatedAt: sample.updatedAt,
    thread: kept.thread.map((m, i) => ({ ...m, time: sample.thread[i]?.time ?? m.time })),
    activities: kept.activities.map((a, i) => ({ ...a, time: sample.activities[i]?.time ?? a.time })),
  }
}

/** Today's samples with the kept tickets in place. */
export function withKeptTickets(samples: readonly Ticket[], kept: readonly Ticket[]): Ticket[] {
  const byId = new Map(kept.map(t => [t.id, t]))
  const isSample = new Set(samples.map(t => t.id))
  return [
    ...[...byId.values()].filter(t => !isSample.has(t.id)),
    ...samples.map(sample => {
      const own = byId.get(sample.id)
      return own ? followSample(own, sample) : sample
    }),
  ]
}
