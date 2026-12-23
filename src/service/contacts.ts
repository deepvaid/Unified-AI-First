/**
 * Who a new ticket can be for: the people already on tickets first, then everyone in Contacts.
 *
 * Pure: `node --test` runs it (`npm run test:service`).
 */
import type { Contact } from '../stores/useContacts.ts'
import type { Ticket } from '../stores/useTickets.ts'

export interface TicketContact {
  /** "Nadia Newcomer - nadia@example.com", as the list's Contact filter writes it. */
  title: string
  name: string
  email: string
  phone: string
}

function choice(name: string, email: string, phone: string): TicketContact {
  const reach = email || phone
  return { title: name && name !== reach ? `${name} - ${reach}` : reach, name: name || reach, email, phone }
}

export const contactChoice = (c: Pick<Contact, 'firstName' | 'lastName' | 'email' | 'phone'>): TicketContact =>
  choice([c.firstName, c.lastName].filter(Boolean).join(' '), c.email, c.phone)

/** The first `limit` people whose name, email or phone holds `query`. Spam senders are never offered. */
export function contactChoices(query: string, tickets: readonly Ticket[], contacts: Iterable<Contact>, limit = 50): TicketContact[] {
  const q = query.trim().toLowerCase()
  const found = new Map<string, TicketContact>()
  const add = (c: TicketContact) => {
    const key = (c.email || c.title).toLowerCase()
    if (!found.has(key) && `${c.title} ${c.phone}`.toLowerCase().includes(q)) found.set(key, c)
  }
  for (const t of tickets) if (t.folder !== 'spam') add(choice(t.customer, t.customerEmail, t.customerPhone))
  for (const contact of contacts) {
    if (found.size >= limit) break
    add(contactChoice(contact))
  }
  return [...found.values()].slice(0, limit)
}
