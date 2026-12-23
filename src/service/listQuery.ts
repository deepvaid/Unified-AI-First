/**
 * The ticket list's filters in its address, so a link, a refresh or Back lands on the same list.
 *
 * Pure: `node --test` runs it (`npm run test:service`).
 */
import type { TicketFilters } from '../stores/useTickets.ts'
import { TICKET_CHANNELS, TICKET_PRIORITIES, TICKET_STATUSES } from './model.ts'

type Query = Readonly<Record<string, unknown>>

export const queryText = (value: unknown): string => (typeof value === 'string' ? value : '')

const queryList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : queryText(value) ? [queryText(value)] : []

/**
 * Names someone chose may hold a comma ("Late, lost"), so each is a value of its own. Links from before
 * that joined them with commas: one value that isn't a known name is read as such a list.
 */
function queryNames(value: unknown, known: readonly string[]): string[] {
  return queryList(value).flatMap(name => (known.includes(name) ? [name] : name.split(',')))
}

const pick = <T extends string>(value: unknown, allowed: readonly T[]): T[] =>
  queryNames(value, allowed).filter((v): v is T => (allowed as readonly string[]).includes(v))

export function filtersFromQuery(q: Query, known: { types: readonly string[]; tags: readonly string[] }): TicketFilters {
  const read = queryText(q.read)
  const within = queryText(q.within)
  return {
    status: pick(q.status, TICKET_STATUSES),
    priority: pick(q.priority, TICKET_PRIORITIES),
    channel: pick(q.channel, TICKET_CHANNELS),
    type: queryNames(q.type, known.types),
    group: queryNames(q.group, []),
    agent: queryText(q.agent),
    contact: queryText(q.contact),
    tags: queryNames(q.tags, known.tags),
    createdWithin: within === 'today' || within === '7d' || within === '30d' ? within : '',
    createdFrom: queryText(q.from),
    createdTo: queryText(q.to),
    readStatus: read === 'Read' || read === 'Unread' ? read : '',
  }
}

export function filtersToQuery(f: TicketFilters): Record<string, string | string[]> {
  const query: Record<string, string | string[]> = {}
  const lists = { status: f.status, priority: f.priority, channel: f.channel, type: f.type, group: f.group, tags: f.tags }
  for (const [key, values] of Object.entries(lists)) if (values.length) query[key] = [...values]
  const texts = { agent: f.agent, contact: f.contact, within: f.createdWithin, from: f.createdFrom, to: f.createdTo, read: f.readStatus }
  for (const [key, value] of Object.entries(texts)) if (value) query[key] = value
  return query
}

/** Which list an address shows, to tell two apart: everything but the open ticket, whatever the order. */
export function listKey(q: Query): string {
  return JSON.stringify(Object.keys(q).filter(key => key !== 'selected' && queryList(q[key]).length).sort().map(key => [key, queryList(q[key])]))
}
