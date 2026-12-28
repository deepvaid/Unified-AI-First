/**
 * What Da Vinci says of a ticket: where it stands, in a few sentences, and the reply it drafts, from what the order really
 * says. A reply holds nothing an internal note says, no promise and no figure that is not on the order.
 *
 * Pure: `node --test` runs it (`npm run test:service`).
 */
import { isEmailAddress } from './model.ts'
import type { Ticket, TicketMessage } from '../stores/useTickets.ts'

export type TicketTopic = 'refund' | 'cancel' | 'problem' | 'exchange' | 'return' | 'delivery' | 'larger order' | 'other'

const PARCEL = '(?:orders?|parcels?|packages?|deliver(?:y|ies)|shipments?|items?|stuff|things?)'
/**
 * The first that fits what the customer wrote. "Cancellation: I ordered the wrong size" is a cancellation. A word alone says
 * little: "it was delivered yesterday, but cracked" asks for no parcel, and "don't cancel it" for no cancellation.
 */
const TOPICS: Array<[TicketTopic, RegExp]> = [
  ['problem', /\b(?:broken?|cracked|damaged?|faulty|defect\w*|torn|scratched|dented|leak\w*|missing|incomplete|wrong (?:colou?r|item|product|one|thing|model|order)|(?:doesn|does ?n|don|won|isn|is no)['’]?t? (?:work|fit|turn on|start|charge)\w*|not working|stopped working)\b/i],
  ['cancel', /\bcancel/i],
  ['refund', /\brefund|\bmoney back\b|\breimburs/i],
  ['exchange', /\bexchang|\b(?:different|wrong|another|other|bigger|smaller|larger) size\b|\bswap\b/i],
  ['return', /\breturn(?:ing|s)?\b|\bsend (?:it|them|this) back\b/i],
  ['larger order', /\bbulk\b|\bwholesale\b|\blarge(?:r)? order\b|\b\d{2,} (?:units|pieces|pcs)\b/i],
  ['delivery', new RegExp([
    `\\bwhere(?:'s|’s| is| are)? (?:is )?(?:my|the|our) (?:\\w+ )?${PARCEL}\\b`, `\\bwhen (?:will|does|do|is|are|can)\\b.*\\b(?:arrive|come|ship|sent|delivered|get|leave)\\b`,
    `\\b(?:not|n['’]t|never)(?: yet| been| even| actually)* (?:received?|arrived?|got|gotten|come|delivered|shipped|sent)\\b`, `\\bwaiting (?:for|on) (?:my|the|our) (?:\\w+ )?${PARCEL}\\b`,
    `\\b(?:track|tracking)\\b`, `\\bany (?:news|update)s? (?:on|about|for) (?:my |the |our )?${PARCEL}\\b`, `\\b(?:has|have|did|is|are) (?:my|the|our) (?:\\w+ )?${PARCEL} (?:\\w+ )?(?:shipped|left|sent|arrived?|ship|on (?:its|the|their) way)\\b`,
  ].join('|'), 'i')],
]
/** "Please don't cancel it", "cancel my subscription": not the order. */
const NO_CANCEL = /\b(?:do not|don['’]?t|please not|never|without) (?:want to |wish to |have to )?cancel|\bcancel\w*\b[^.!?]*\b(?:subscription|membership|plan|newsletter|account)\b|\b(?:subscription|membership)\b[^.!?]*\bcancel/i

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
    const found = TOPICS.find(([topic, words]) => words.test(text) && !(topic === 'cancel' && NO_CANCEL.test(text)))
    if (found) return found[0]
    // It says something about cancelling, and not that this order should be.
    if (NO_CANCEL.test(text)) return 'other'
  }
  return 'other'
}
export const TOPIC_SAID: Record<TicketTopic, string> = {
  refund: 'a refund', cancel: 'a cancellation', problem: 'something that is wrong with an order', exchange: 'an exchange', return: 'a return', delivery: 'a delivery', 'larger order': 'a larger order', other: '',
}

/** What is known of the order a ticket is about. Amounts and days arrive written. */
export interface OrderKnown {
  number: string
  /** "Cancelled", "Completed", as its page has it. */
  status: string
  /** Given back so far, whether that is all of it, and the day when it was one refund. */
  refunded?: { amount: string; all: boolean; on?: string }
  /** The money was taken: an order that was never paid, or whose payment was voided, has nothing to give back. */
  isCharged: boolean
  /** Paid outside the store: a refund is only recorded here, and somebody sends the money. */
  isByHand: boolean
  /** Sold at a register, and taken along. */
  isRegister: boolean
  canCancel: boolean
  hasLeft: boolean
  isDelivered: boolean
  isReturning: boolean
  parcel?: { courier?: string; tracking?: string }
}

const isCancelled = ({ status }: OrderKnown): boolean => /^cancelled$/i.test(status)
const withCourier = ({ parcel }: OrderKnown): string => (parcel?.courier ? ` with ${parcel.courier}` : '')

/** Where the order stands, for the person who answers: "was refunded in full". That it was sent says nothing of where it is now. */
export function orderStands(order: OrderKnown): string {
  if (order.refunded) return `${order.refunded.all ? 'was refunded in full' : `has ${order.refunded.amount} refunded`}${order.refunded.on ? ` on ${order.refunded.on}` : ''}${order.isByHand ? ', by hand' : ''}`
  if (isCancelled(order)) return `is cancelled${order.isCharged ? '' : ', and was not charged'}`
  if (order.isReturning) return 'has a return requested, and is not refunded yet'
  if (order.isRegister) return 'was sold in the shop'
  if (order.isDelivered) return 'was delivered'
  if (order.hasLeft) return `was sent${withCourier(order)}`
  // A sale can be completed before its parcel is marked as sent.
  if (/^completed$/i.test(order.status)) return 'is completed'
  return `has not been sent yet${order.canCancel ? ', so it can still be cancelled' : ''}`
}

const refundedLine = ({ number, refunded }: OrderKnown): string =>
  `${refunded!.all ? `Order ${number} was refunded in full` : `A part of order ${number} was refunded`}${refunded!.on ? ` on ${refunded!.on}` : ''}: ${refunded!.amount} went back the way you paid.`
const sentLine = (order: OrderKnown): string => `${order.isDelivered ? `Order ${order.number} shows as delivered.` : `Order ${order.number} was sent${withCourier(order)}.`}${order.parcel?.tracking ? ` The tracking number is ${order.parcel.tracking}.` : ''}`
const returningLine = ({ number }: OrderKnown): string => `We have your return request for order ${number}. It has not been refunded yet, and I’ll let you know as soon as it is.`

const WHICH = 'Which order is it about? The number is in the email you got when you ordered.'
/** The body of a reply, or null when the app knows nothing that answers it. It says of an order only what is certain. */
function bodyFor(topic: TicketTopic, order: OrderKnown | null, words: string): string | null {
  const back = 'If you want to give something back, tell me which item it is.'
  switch (topic) {
    case 'refund':
      if (!order) return `Thank you for writing about a refund. ${WHICH}`
      if (order.refunded && order.isByHand) return `I’m checking your refund for order ${order.number}, and will let you know when it was sent.`
      if (order.refunded) return `${refundedLine(order)} If you don’t see it yet, your bank can tell you when it arrives.`
      if (!order.isCharged) return `${isCancelled(order) ? `Order ${order.number} is cancelled, and you were not charged for it` : `We have no payment for order ${order.number}`}, so there is nothing to refund.`
      if (order.isReturning) return returningLine(order)
      return `Order ${order.number} has not been refunded yet. I’m looking into it, and will let you know what happens next.`
    case 'cancel':
      if (!order) return `Thank you for letting us know. ${WHICH}`
      if (isCancelled(order)) return `Order ${order.number} is cancelled, so it won’t be sent.${order.refunded && !order.isByHand ? ` ${refundedLine(order)}` : ''}`
      if (order.refunded?.all && !order.isByHand) return refundedLine(order)
      if (order.isReturning) return returningLine(order)
      if (order.isRegister) return `${order.number} was bought in our shop. ${back}`
      if (order.canCancel) return `Order ${order.number} has not been sent yet, so it can still be cancelled. Shall I cancel it for you?`
      return `${order.hasLeft ? sentLine(order) : ''} ${order.hasLeft ? 'That means I can’t cancel it any more.' : `Order ${order.number} can’t be cancelled any more.`} If you don’t want to keep it, tell me, and I’ll explain how to send it back.`.trim()
    case 'delivery':
      if (!order) return `Thank you for asking about your delivery. ${WHICH}`
      if (order.isReturning) return returningLine(order)
      if (order.isRegister) return `${order.number} was bought in our shop. Are you asking about another order?`
      if (isCancelled(order)) return `Order ${order.number} is cancelled, so it won’t be sent.`
      if (order.refunded?.all && !order.isByHand) return refundedLine(order)
      if (order.hasLeft) return sentLine(order)
      return /^completed$/i.test(order.status) ? `I’m checking where order ${order.number} is, and will let you know.` : `Order ${order.number} has not been sent yet. I’ll send you the tracking number as soon as it has.`
    case 'problem':
      return `I’m sorry that something is wrong with your order. Which item is it, and could you send me a photo of it?${order ? '' : ` ${WHICH}`}`
    case 'exchange': {
      const isSize = /\bsize\b/i.test(words)
      const isSaid = /\bsize (?:xxs|xs|s|m|l|xl|xxl|\d{1,2})\b/i.test(words)
      return `Thank you for letting us know that you need ${isSize ? 'another size' : 'an exchange'}${order ? ` for order ${order.number}` : ''}.${isSaid ? ' I’ll come back to you about the exchange.' : isSize ? ' Which size would you like instead?' : ' Which item is it, and what would you like instead?'}${order ? '' : ` ${WHICH}`}`
    }
    case 'return':
      return `Thank you for letting us know that you would like to send something back${order ? ` from order ${order.number}` : ''}. Which item is it, and is anything wrong with it?${order ? '' : ` ${WHICH}`}`
    case 'larger order':
      return 'Thank you for asking about a larger order. Which products do you need, how many of each, and by when?'
    case 'other':
      return null
  }
}

const GREETS = /^(?:hi|hello|hey|dear|good (?:morning|afternoon|evening)|hola|bonjour|hallo|guten|ciao|olá)\b/i

/** "Rohan"; "Anna" for Dr. Anna Ward; "there" for a company, an address or a number. */
export function greetedAs(customer: string): string {
  const name = customer.trim().replace(/^(?:dr|mr|mrs|ms|miss|mx|prof)\.?\s+/i, '')
  const words = name.split(/\s+/)
  const isPerson = !!name && !isEmailAddress(name) && /^\p{L}[\p{L}'’-]+$/u.test(words[0]!) && words.length <= 3 && !/^the$/i.test(words[0]!) && !/\b(?:ltd|inc|llc|gmbh|co|corp|plc|pty|shop|store|team|desk|company|group|service|support)\b\.?$/i.test(name)
  return isPerson ? words[0]! : 'there'
}

export interface ReplyDraft {
  text: string
  /**
   * Whether it answers from what the app knows, says what somebody asked for, only asks whether all is well after the team's own
   * answer, or only that the message arrived.
   */
  from: 'order' | 'words' | 'answered' | 'nothing'
  topic: TicketTopic
}
/**
 * The reply to a ticket, without the sign-off, which the reply box adds. `message`: the words somebody wants in it. `unknown`: a
 * number the customer names that is none of their orders. `seesOrders`: without them, asking for the order's number would help nobody.
 */
export function replyFor(ticket: Pick<Ticket, 'subject' | 'customer' | 'thread'>, order: OrderKnown | null, more: { message?: string | null; unknown?: string; seesOrders?: boolean } = {}): ReplyDraft {
  const { message, unknown, seesOrders = true } = more
  const topic = topicOf(ticket)
  const hello = `Hi ${greetedAs(ticket.customer)},`
  if (message) {
    const words = message.trim().replace(/^\p{Ll}/u, (letter) => letter.toUpperCase())
    const whole = /[\p{L}\p{N}%)]$/u.test(words) ? `${words}.` : words
    return { text: GREETS.test(whole) ? whole : `${hello}\n\n${whole}`, from: 'words', topic }
  }
  const isAboutOrder = /^(?:refund|cancel|delivery)$/.test(topic)
  if (isAnswered(ticket) && !(isAboutOrder && order)) return { text: `${hello}\n\nI’d like to check that this is solved for you. Is there anything else you need?`, from: 'answered', topic }
  if (unknown && isAboutOrder) return { text: `${hello}\n\nI can’t find order ${unknown} under your email address. Could you check the number for me?`, from: 'order', topic }
  const said = byCustomer(ticket).map(({ body }) => body).join(' ')
  const body = seesOrders || /^(?:larger order|problem)$/.test(topic) ? bodyFor(topic, order, `${ticket.subject} ${said}`) : null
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
