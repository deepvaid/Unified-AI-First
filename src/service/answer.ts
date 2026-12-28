/**
 * What Da Vinci says of a ticket: where it stands, in a few sentences, and the reply it drafts, from what the order really
 * says. A reply holds nothing an internal note says, no promise and no figure that is not on the order.
 *
 * Pure: `node --test` runs it (`npm run test:service`).
 */
import { tagValues } from './replies.ts'
import type { Ticket, TicketMessage } from '../stores/useTickets.ts'

export type TicketTopic = 'refund' | 'cancel' | 'exchange' | 'return' | 'delivery' | 'larger order' | 'other'

/** The first that fits what the customer wrote. "Cancellation: I ordered the wrong size" is a cancellation. */
const TOPICS: Array<[TicketTopic, RegExp]> = [
  ['cancel', /\bcancel/i],
  ['refund', /\brefund|\bmoney back\b|\breimburs/i],
  ['exchange', /\bexchang|\b(?:different|wrong|another|other|bigger|smaller|larger) size\b|\bswap\b/i],
  ['return', /\breturn(?:ing|s)?\b|\bsend (?:it|them|this) back\b/i],
  ['larger order', /\bbulk\b|\bwholesale\b|\blarge(?:r)? order\b|\b\d{2,} (?:units|pieces|pcs)\b/i],
  ['delivery', /\bwhere(?:'s|’s| is| are)? (?:is )?(?:my|the|our) (?:order|parcel|package|delivery|shipment)\b|\btracking\b|\bdeliver(?:y|ed)\b|\barriv(?:e|ed|al)\b|\bshipp(?:ed|ing)\b|\bdispatch/i],
]

const byCustomer = (ticket: Pick<Ticket, 'thread'>): TicketMessage[] => ticket.thread.filter(({ role }) => role === 'customer')
const byTeam = (ticket: Pick<Ticket, 'thread'>): TicketMessage[] => ticket.thread.filter(({ role, action }) => role === 'agent' && action !== 'forwarded')

/** What the customer wrote last, and what the team answered last. The bot's receipt is no answer. */
export const lastWords = (ticket: Pick<Ticket, 'thread'>): { customer?: TicketMessage; team?: TicketMessage } => ({ customer: byCustomer(ticket).pop(), team: byTeam(ticket).pop() })
/** The team has answered, and the customer has not written since. */
export function isAnswered(ticket: Pick<Ticket, 'thread'>): boolean {
  const { customer, team } = lastWords(ticket)
  return !!team && (!customer || team.time >= customer.time)
}

/** What it is about: by the newest message that says so, then by its subject. */
export function topicOf(ticket: Pick<Ticket, 'thread' | 'subject'>): TicketTopic {
  for (const text of [...byCustomer(ticket).map(({ body }) => body).reverse(), ticket.subject]) {
    const found = TOPICS.find(([, words]) => words.test(text))
    if (found) return found[0]
  }
  return 'other'
}
export const TOPIC_SAID: Record<TicketTopic, string> = {
  refund: 'a refund', cancel: 'a cancellation', exchange: 'another size', return: 'a return', delivery: 'a delivery', 'larger order': 'a larger order', other: '',
}

/** What is known of the order a ticket is about. Amounts and days arrive written. */
export interface OrderKnown {
  number: string
  /** "Cancelled", "Completed", as its page has it. */
  status: string
  /** Given back so far, and whether that is all of it. */
  refunded?: { amount: string; all: boolean; on?: string }
  isPaid: boolean
  canCancel: boolean
  hasLeft: boolean
  isDelivered: boolean
  isReturning: boolean
  parcel?: { courier?: string; tracking?: string }
}

/** Where the order stands, for the person who answers: "was refunded in full". */
export function orderStands(order: OrderKnown): string {
  if (order.refunded) return `${order.refunded.all ? 'was refunded in full' : `has ${order.refunded.amount} refunded`}${order.refunded.on ? ` on ${order.refunded.on}` : ''}`
  if (/^cancelled$/i.test(order.status)) return 'is cancelled'
  if (order.isReturning) return 'has a return requested, and is not refunded yet'
  if (order.isDelivered) return 'was delivered'
  if (order.hasLeft) return `is on its way${order.parcel?.courier ? ` with ${order.parcel.courier}` : ''}`
  return `has not been sent yet${order.canCancel ? ', so it can still be cancelled' : ''}`
}

const refundedLine = ({ number, refunded }: OrderKnown): string =>
  `${refunded!.all ? `Order ${number} was refunded in full` : `A part of order ${number} was refunded`}${refunded!.on ? ` on ${refunded!.on}` : ''}: ${refunded!.amount} went back the way you paid.`
const parcelLine = ({ parcel }: OrderKnown): string => (parcel?.tracking ? ` The tracking number is ${parcel.tracking}.` : '')
const sentLine = (order: OrderKnown): string => (order.isDelivered ? `Order ${order.number} shows as delivered.` : `Order ${order.number} is on its way${order.parcel?.courier ? ` with ${order.parcel.courier}` : ''}.`) + parcelLine(order)

/** The body of a reply, or null when the app knows nothing that answers it. */
function bodyFor(topic: TicketTopic, order: OrderKnown | null, words: string): string | null {
  const WHICH = 'Which order is it about? The number is in the email you got when you ordered.'
  switch (topic) {
    case 'refund':
      if (!order) return `Thank you for writing about a refund. ${WHICH}`
      if (order.refunded) return `${refundedLine(order)} If you don’t see it yet, your bank can tell you when it arrives.`
      if (order.isReturning) return `We have your return request for order ${order.number}. It has not been refunded yet, and I’ll let you know as soon as it is.`
      return `Order ${order.number} has not been refunded yet. I’m looking into it, and will let you know what happens next.`
    case 'cancel':
      if (!order) return `Thank you for letting us know. ${WHICH}`
      if (/^cancelled$/i.test(order.status)) return `Order ${order.number} is cancelled, so it won’t be sent.${order.refunded ? ` ${refundedLine(order)}` : ''}`
      if (order.refunded?.all) return refundedLine(order)
      if (order.canCancel) return `Order ${order.number} has not been sent yet, so it can still be cancelled. Shall I cancel it for you?`
      if (order.hasLeft) return `${sentLine(order)} That means I can’t cancel it any more. If you don’t want to keep it, tell me, and I’ll explain how to send it back.`
      return `Order ${order.number} can’t be cancelled any more. If you don’t want to keep it, tell me, and I’ll explain how to send it back.`
    case 'delivery':
      if (!order) return `Thank you for asking about your delivery. ${WHICH}`
      if (/^cancelled$/i.test(order.status) || order.refunded?.all) return `Order ${order.number} ${orderStands(order)}, so it is not on its way.`
      return order.hasLeft ? sentLine(order) : `Order ${order.number} has not been sent yet. I’ll send you the tracking number as soon as it has.`
    case 'exchange':
      return `Thank you for letting us know that you need another size${order ? ` for order ${order.number}` : ''}.${/\bsize (?:xxs|xs|s|m|l|xl|xxl|\d{1,2})\b/i.test(words) ? ' I’ll come back to you about the exchange.' : ' Which size would you like instead?'}${order ? '' : ` ${WHICH}`}`
    case 'return':
      return `Thank you for letting us know that you would like to send something back${order ? ` from order ${order.number}` : ''}. Which item is it, and is anything wrong with it?${order ? '' : ` ${WHICH}`}`
    case 'larger order':
      return 'Thank you for asking about a larger order. Which products do you need, how many of each, and by when?'
    case 'other':
      return null
  }
}

const GREETS = /^(?:hi|hello|hey|dear|good (?:morning|afternoon|evening)|hola|bonjour|hallo|guten|ciao|olá)\b/i

export interface ReplyDraft {
  text: string
  /** Whether it answers the question from what the app knows, says what somebody asked for, or only that the message arrived. */
  from: 'order' | 'words' | 'nothing'
  topic: TicketTopic
}
/**
 * The reply to a ticket, without the sign-off, which the reply box adds. `message`: the words somebody wants in it.
 * `seesOrders`: without them, asking the customer for the order's number would help nobody.
 */
export function replyFor(ticket: Pick<Ticket, 'number' | 'subject' | 'status' | 'customer' | 'customerEmail' | 'thread'>, order: OrderKnown | null, message?: string | null, seesOrders = true): ReplyDraft {
  const topic = topicOf(ticket)
  const hello = `Hi ${tagValues(ticket, { name: '', jobTitle: '' }).CONTACT_FIRST_NAME},`
  if (message) {
    const words = message.trim().replace(/^\p{Ll}/u, (letter) => letter.toUpperCase())
    const whole = /[\p{L}\p{N}]$/u.test(words) ? `${words}.` : words
    return { text: GREETS.test(whole) ? whole : `${hello}\n\n${whole}`, from: 'words', topic }
  }
  const said = byCustomer(ticket).map(({ body }) => body).join(' ')
  const body = seesOrders || topic === 'larger order' ? bodyFor(topic, order, `${ticket.subject} ${said}`) : null
  return { text: `${hello}\n\n${body ?? 'Thank you for your message. I’m looking into it, and will get back to you.'}`, from: body ? 'order' : 'nothing', topic }
}

/** "Rohan", and "Fraud Prevention Desk" as it is. */
export const firstName = (name: string): string => { const words = name.trim().split(/\s+/); return words.length > 2 ? name.trim() : words[0] || name }
/**
 * Where a ticket stands, for whoever answers it. Nothing the customer wrote is in it: those words are on the card, apart.
 * `ago`: how long since, in words.
 */
export function ticketStands(ticket: Pick<Ticket, 'number' | 'subject' | 'customer' | 'status' | 'assignee' | 'thread' | 'folder'>, order: OrderKnown | null, more: { ago: (iso: string) => string; isMine?: boolean; isLate?: boolean }): string {
  const { customer, team } = lastWords(ticket)
  const topic = TOPIC_SAID[topicOf(ticket)]
  const who = firstName(ticket.customer)
  const status = { New: 'new', Open: 'open', Pending: 'pending', 'On Hold': 'on hold', Closed: 'closed' }[ticket.status]
  const where = ticket.folder === 'spam' ? 'in Spam' : ticket.folder === 'trash' ? 'in the trash' : status
  return [
    `Ticket ${ticket.number} from ${ticket.customer} is ${where} and ${ticket.assignee ? `with ${more.isMine ? 'you' : ticket.assignee}` : 'has nobody on it'}.`,
    topic ? `It is about ${topic}.` : '',
    order ? `Order ${order.number} ${orderStands(order)}.` : '',
    !customer ? '' : !team ? `${who} wrote ${more.ago(customer.time)}${ticket.folder === 'spam' ? '' : ', and nobody has answered yet'}.`
      : team.time >= customer.time ? `${firstName(team.author)} answered ${more.ago(team.time)}, and ${who} has not written since.`
        : `${who} wrote again ${more.ago(customer.time)}, after the last answer.`,
    more.isLate ? 'The first answer is overdue.' : '',
  ].filter(Boolean).join(' ')
}
