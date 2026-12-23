/**
 * What an inbox's settings give a ticket: the address a reply goes out from, its sign-off, the templates an
 * agent can insert, whose turn a new ticket is, and when a reply is due.
 *
 * Signatures and templates are HTML in Settings; the reply box is plain text, so they are turned into it.
 *
 * Pure: `node --test` runs it (`npm run test:service`).
 */
import type { Ticket } from '../stores/useTickets.ts'
import { fillHtmlTags, isEmailAddress, verifiedEmails, type ReplyTemplate, type ServiceAgent, type SupportEmail } from './model.ts'

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' }

/** The editor's HTML as text: a blank line between paragraphs, list items on their own lines, a link's address after its words. */
export function asPlainText(html: string): string {
  return html
    .replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_, items: string) => {
      let n = 0
      return `${items.replace(/<li[^>]*>/gi, () => `\n${++n}. `)}\n\n`
    })
    .replace(/<li[^>]*>/gi, '\n- ')
    .replace(/<\/p>\s*<\/li>/gi, '')
    .replace(/<a\b[^>]*\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href: string, words: string) =>
      (href.replace(/^(mailto|tel):/i, '') === words ? words : `${words} (${href})`))
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|ul|blockquote|h\d|div)>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#\d+|\w+);/g, (match, name: string) => (name.startsWith('#') ? String.fromCodePoint(Number(name.slice(1))) : ENTITIES[name] ?? match))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** What the tags in a template or a signature stand for on this ticket. */
export function tagValues(
  ticket: Pick<Ticket, 'number' | 'subject' | 'status' | 'customer' | 'customerEmail'>,
  agent: Pick<ServiceAgent, 'name' | 'jobTitle'>,
): Record<string, string> {
  // A customer known only by an address or a number has no first name to greet.
  const named = !!ticket.customer.trim() && !isEmailAddress(ticket.customer) && /\p{L}/u.test(ticket.customer)
  return {
    TICKET_NUMBER: ticket.number,
    TICKET_SUBJECT: ticket.subject,
    TICKET_STATUS: ticket.status,
    CONTACT_FIRST_NAME: named ? ticket.customer.trim().split(/\s+/)[0]! : 'there',
    CONTACT_NAME: ticket.customer,
    CONTACT_EMAIL: ticket.customerEmail,
    AGENT_NAME: agent.name,
    AGENT_JOB_TITLE: agent.jobTitle,
  }
}

/** A template or a signature, ready for the reply box. */
export const filledText = (html: string, values: Readonly<Record<string, string>>): string => asPlainText(fillHtmlTags(html, values))

/** The sign-off a reply box starts with, a blank line above it. Nothing for an inbox without a signature. */
export function signOff(signature: string, values: Readonly<Record<string, string>>): string {
  const text = filledText(signature, values)
  return text && `\n\n${text}`
}

/** The address a reply goes out from: the chosen one while it can still send, else the inbox's default. '' when none can. */
export function replyFrom(emails: readonly SupportEmail[], chosen = ''): string {
  const verified = verifiedEmails(emails)
  return (verified.find(e => e.address === chosen) ?? verified.find(e => e.isDefault) ?? verified[0])?.address ?? ''
}

/** The templates an agent can insert in this inbox: its own and the shared ones. Notifications are the system's. */
export const templatesFor = (templates: readonly ReplyTemplate[], inboxId: string): ReplyTemplate[] =>
  templates.filter(t => t.kind === 'reply' && (t.inboxId === null || t.inboxId === inboxId))

/** Round robin: the agent after the one who has the inbox's newest assigned ticket. */
export function nextInTurn(agents: readonly string[], inboxTickets: readonly Pick<Ticket, 'assignee' | 'createdAt'>[]): string {
  const newest = inboxTickets
    .filter(t => agents.includes(t.assignee))
    .reduce<Pick<Ticket, 'assignee' | 'createdAt'> | null>((last, t) => (last && last.createdAt >= t.createdAt ? last : t), null)
  return agents[(newest ? agents.indexOf(newest.assignee) + 1 : 0) % agents.length] ?? ''
}

const HOUR = 60 * 60 * 1000

/**
 * When the first reply is due, by the inbox's SLA, and where that stands: `soon` within the last hour,
 * `late` past it. Null once an agent has replied, on a closed ticket, or without an SLA.
 */
export function replyDue(
  ticket: Pick<Ticket, 'createdAt' | 'status' | 'folder' | 'thread'>, slaMinutes: number | null, now: number,
): { at: number; state: 'due' | 'soon' | 'late' } | null {
  if (slaMinutes === null || ticket.status === 'Closed' || ticket.folder !== 'inbox') return null
  if (ticket.thread.some(m => m.role === 'agent' && m.action !== 'forwarded')) return null
  const at = Date.parse(ticket.createdAt) + slaMinutes * 60 * 1000
  return { at, state: now >= at ? 'late' : at - now <= HOUR ? 'soon' : 'due' }
}
