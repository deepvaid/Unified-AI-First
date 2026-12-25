// What a job shows before anything happens, as plain data: it is kept in the conversation and drawn by
// DvJobCard on every surface. Pure types and the two rules a kept card needs.

import { localDateKey } from '../../utils/localDate.ts'
import { shipAsked } from './ship.ts'
import type { Parcel } from '../../commerce/fulfillment.ts'
import type { PromotionInput } from '../../stores/useCommerce.ts'

/** What the button does. Everything it needs is in it: the card is acted on as it was read, or not at all. */
export type JobAct =
  | { kind: 'new-coupon'; input: PromotionInput }
  /** Marks each order shipped with the parcel the card shows. */
  | { kind: 'ship-orders'; orders: Array<{ orderId: number; number: string; parcel: Parcel }> }
  /** The page finishes it, with the form filled in. */
  | { kind: 'open-order'; orderId: number; start?: 'refund' | 'cancel'; amount?: number }
  | { kind: 'open-page'; routeName: 'Inventory' | 'ProductEdit' | 'SalesOrders'; params?: Record<string, string>; query?: Record<string, string> }

export interface JobRow {
  label: string
  value: string
  /** The value now, when the job changes it. */
  was?: string
}

export interface JobStatus {
  status: string
  /** MpStatusChip's own type. */
  type: 'order' | 'payment' | 'fulfillment' | 'coupon'
  /** What the status is of, where the word alone does not say: "Payment". */
  label?: string
}

/** What a product's picture is looked up by when the card is drawn: a kept card holds no picture. */
export interface JobPicture {
  productId?: number
  sku?: string
  /** "M / Sand": the picture of the color bought. */
  variantTitle?: string
}

/** A line of the order. */
export interface JobProduct extends JobPicture {
  name: string
  /** "M · Sand", as the order's page says it. */
  variant?: string
  qty: number
}

/** A discount code, as the card draws one. */
export interface JobCoupon {
  /** "20% off". */
  off: string
  /** "the whole order". */
  of: string
  code: string
  /** "Dec 24, 2026 to Dec 27, 2026". */
  runs: string
  /** "Online Store". */
  where: string
  /** "No limit on uses". */
  uses: string
}

/** One of several things found, each opened on its own. */
export interface JobItem {
  id: string
  title: string
  subtitle: string
  statuses: JobStatus[]
  act: JobAct
  /** The product, or the first one in the order. */
  picture?: JobPicture
  /** The row's figure: "2 left", "$54.99". */
  figure?: string
}

export interface JobCardProps {
  /** Drawn no more: on a card of an older conversation. */
  icon?: string
  title: string
  subtitle?: string
  statuses?: JobStatus[]
  /** What the order came to, beside its number. */
  total?: string
  /** The figure the job is about, and what it is: "$1,180", "to give back". */
  figure?: { value: string; note: string }
  /** The first of the order's products, and how many more it has. */
  products?: JobProduct[]
  more?: number
  coupon?: JobCoupon
  rows?: JobRow[]
  items?: JobItem[]
  /** The one button. `confirm` does it here; `open` goes to the page. None for a card that only shows. */
  button?: { label: string; does: 'confirm' | 'open'; act: JobAct }
  /**
   * open: waiting for the button · done · undone · closed: from a conversation opened again, when what it
   * shows may have changed since.
   */
  state: 'open' | 'done' | 'undone' | 'closed'
  /** What happened, once it is done or undone. */
  result?: string
  /** What Undo takes back. */
  undo?: { kind: 'new-coupon'; promotionId: number } | { kind: 'ship-orders'; day: string; orders: Array<{ orderId: number; number: string; tracking?: string }> }
}

/**
 * A card of a conversation that is opened again: a change nobody confirmed is not confirmed from memory. Orders marked
 * as shipped today can still be taken back today: the store checks each of them again.
 */
export function settleJob(card: JobCardProps, now = new Date()): void {
  if (card.state === 'open' && card.button?.does === 'confirm') card.state = 'closed'
  if (card.undo?.kind !== 'ship-orders' || card.undo.day !== localDateKey(now)) delete card.undo
}

const LEAD = '(?:(?:yes|yeah|yep|yup|ok|okay|sure|please|and|so|then|now|just|no|nope|nah|sorry|actually|wait|oh|oops|um|uh|well|right|great|da vinci|(?:can|could|would|will) you|i want to|i would like to|i\'d like to|let\'s)[, ]+)*'
const CARD = '(?:it|that(?: one)?|this(?: one)?|them|these|those|all(?: of (?:it|them))?|everything|(?:the |that |this )?(?:shipping|shipment|coupon|card))'
const IT = `(?: ${CARD})?`
const END = '(?:[, ]+(?:please|now|then|again|thanks|thank you|for now|instead|(?:it\'s |that\'s )?(?:the )?wrong (?:one|order|orders|number)))*'
const PRESSES = new RegExp(`^${LEAD}(?:yes|yeah|yep|yup|ok|okay|sure|approved?${IT}|(?:i )?confirm(?:ed)?${IT}|do (?:it|that|so|them)|go (?:ahead(?: and do it)?|for it)|proceed|create (?:it|the coupon|coupon)|(?:press|click|tap|hit|push)(?: on)? (?:it|that|the (?:blue )?button|confirm|yes)|(?:(?:that|it|this)(?:'s| is| looks) |looks |sounds )(?:right|correct|good|fine|perfect))${END}$`)
const DROPS = new RegExp(`^${LEAD}(?:no|nope|nah|no thanks|never ?mind|not (?:now|yet)|don't(?: do${IT})?|leave (?:it|that|them)|(?:cancel|forget|drop|scrap|stop|discard|dismiss)${IT})${END}$`)
const TAKES_BACK = new RegExp(`^${LEAD}(?:(?:undo|revert|reverse|cancel|unship|un-?mark)${IT}|undo the change|(?:take|bring|put) (?:it|that|them|those) back|(?:mark|set) (?:it|that|them|those) as (?:not |un)shipped)${END}$`)

/** The card a message names: "cancel the coupon" is never about the shipment beside it. */
export const kindNamed = (text: string): 'new-coupon' | 'ship-orders' | null =>
  /\bcoupon\b/i.test(text) ? 'new-coupon' : /\b(?:shipping|shipment)\b/i.test(text) ? 'ship-orders' : null

/**
 * What a short message means to the card above it: "yes" and "do it" ask to press its button, "cancel that" drops it,
 * and once it is done "undo that" takes it back. A person presses the button all the same. Null when it is about something else.
 */
export function saidToCard(text: string, card: Pick<JobCardProps, 'state' | 'button' | 'undo'>): 'press' | 'drop' | 'undo' | null {
  const said = text.toLowerCase().replace(/[’`]/g, "'").replace(/[.!?]+/g, ' ').replace(/\s+/g, ' ').replace(/ ,/g, ',').trim()
  const kind = kindNamed(said)
  if (kind && kind !== (card.undo ?? card.button?.act)?.kind) return null
  if (card.state === 'done' && card.undo) return TAKES_BACK.test(said) ? 'undo' : null
  if (card.state !== 'open' || card.button?.does !== 'confirm') return null
  if (DROPS.test(said)) return 'drop'
  if (PRESSES.test(said) || said === card.button.label.toLowerCase()) return 'press'
  // "Mark it as shipped" under the card that waits to do just that.
  const ship = card.button.act.kind === 'ship-orders' ? shipAsked(text, true) : null
  const same = ship && !ship.carrier && !ship.noCarrier && !ship.tracking && !ship.except && !ship.unclear && !ship.also
    && (!ship.orders ? !/\b(?:orders?|another)\b/i.test(text) : ship.orders.by === 'shown' && !ship.orders.first && !ship.orders.nth && !ship.orders.count)
  return same ? 'press' : null
}
