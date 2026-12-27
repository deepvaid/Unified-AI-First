// What a job shows before anything happens, as plain data: it is kept in the conversation and drawn by
// DvJobCard on every surface. Pure types and the two rules a kept card needs.

import { localDateKey } from '../../utils/localDate.ts'
import { shipAsked } from './ship.ts'
import type { Parcel } from '../../commerce/fulfillment.ts'
import type { ProductChange } from '../../commerce/productChange.ts'
import type { DraftOrderInput, PromotionInput } from '../../stores/useCommerce.ts'

/** What the button does. Everything it needs is in it: the card is acted on as it was read, or not at all. */
export type JobAct =
  | { kind: 'new-coupon'; input: PromotionInput }
  /** Marks each order shipped with the parcel the card shows. */
  | { kind: 'ship-orders'; orders: Array<{ orderId: number; number: string; parcel: Parcel }> }
  /** A price, or a product's place in the store: from how it stands to how it should. Never from anything else. */
  | { kind: 'edit-product'; what: 'price' | 'store'; productId: number; name: string; from: ProductChange; to: ProductChange }
  /** `was`: what both places had. `isNew`: the item was never kept at `to`. */
  | { kind: 'move-stock'; item: string; name: string; units: number; from: string; to: string; was: { from: number; to: number }; isNew?: true }
  /** `units` is what the place has afterwards. `asks`: somebody else has to approve it. */
  | { kind: 'change-stock'; item: string; name: string; at: string; was: number; units: number; reason: string; counted?: true; asks?: true }
  | { kind: 'new-draft'; input: DraftOrderInput }
  /** The page finishes it, with the form filled in. */
  | { kind: 'open-order'; orderId: number; start?: 'refund' | 'cancel'; amount?: number }
  /** The answer to the question above the card, as a request in full. */
  | { kind: 'answer'; request: string; productId?: number }
  | { kind: 'open-page'; routeName: 'GetStarted' | 'Inventory' | 'Products' | 'ProductNew' | 'ProductEdit' | 'SalesOrders' | 'SalesChannelDetail' | 'CreateDraftOrder' | 'EditDraftOrder'; params?: Record<string, string>; query?: Record<string, string> }

export interface JobRow {
  label: string
  value: string
  /** The value now, when the job changes it. */
  was?: string
}

export interface JobStatus {
  status: string
  /** MpStatusChip's own type. */
  type: 'order' | 'payment' | 'fulfillment' | 'coupon' | 'stock' | 'general'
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
  /** How many of it; none on a card about the product itself. */
  qty?: number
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
  /** The figure the job is about, and what it is: "$1,180", "to give back". `was`: the one it takes the place of. */
  figure?: { value: string; note: string; was?: string }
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
  /** Once it is done: the page that shows it. */
  link?: { label: string; act: JobAct }
  /** What Undo takes back. */
  undo?:
    | { kind: 'new-coupon'; promotionId: number }
    | { kind: 'ship-orders'; day: string; orders: Array<{ orderId: number; number: string; tracking?: string }> }
    /** What is on the button is what is taken back. `request`: the one that was sent for approval. */
    | { kind: 'edit-product' | 'move-stock' | 'change-stock'; day: string; request?: string }
    /** `madeAt`: a number is given out again once its draft has become an order. */
    | { kind: 'new-draft'; day: string; draftId: number; madeAt: string }
}

/**
 * A card of a conversation that is opened again: a change nobody confirmed is not confirmed from memory. What was done
 * today can still be taken back today: whether it still stands is checked again.
 */
export function settleJob(card: JobCardProps, now = new Date()): void {
  if (card.state === 'open' && card.button?.does === 'confirm') card.state = 'closed'
  if (!card.undo || !('day' in card.undo) || card.undo.day !== localDateKey(now)) delete card.undo
}

const LEAD = '(?:(?:yes|yeah|yep|yup|ok|okay|sure|please|and|so|then|now|just|no|nope|nah|sorry|actually|wait|oh|oops|um|uh|well|right|great|da vinci|(?:can|could|would|will) you|i want to|i would like to|i\'d like to|let\'s)[, ]+)*'
const CARD = '(?:it|that(?: one)?|this(?: one)?|them|these|those|all(?: of (?:it|them))?|everything|(?:the |that |this )?(?:shipping|shipment|coupon|card|price(?: change)?|stock(?: change| move)?|move|transfer|draft(?: order)?|change|request))'
const IT = `(?: ${CARD})?`
const END = '(?:[, ]+(?:please|now|then|again|thanks|thank you|for now|instead|(?:it\'s |that\'s )?(?:the )?wrong (?:one|order|orders|number)))*'
const PRESSES = new RegExp(`^${LEAD}(?:yes|yeah|yep|yup|ok|okay|sure|approved?${IT}|(?:i )?confirm(?:ed)?${IT}|do (?:it|that|so|them)|go (?:ahead(?: and do it)?|for it)|proceed|(?:create|save|change) (?:it|the coupon|coupon|the price|the draft|it as a draft)|(?:press|click|tap|hit|push)(?: on)? (?:it|that|the (?:blue )?button|confirm|yes)|(?:(?:that|it|this)(?:'s| is| looks) |looks |sounds )(?:right|correct|good|fine|perfect))${END}$`)
const DROPS = new RegExp(`^${LEAD}(?:no|nope|nah|no thanks|never ?mind|not (?:now|yet)|don't(?: do${IT})?|leave (?:it|that|them)|(?:cancel|forget|drop|scrap|stop|discard|dismiss)${IT})${END}$`)
const TAKES_BACK = new RegExp(`^${LEAD}(?:(?:undo|revert|reverse|cancel|unship|un-?mark)${IT}|undo the change|(?:take|bring|put|move|change|set) (?:it|that|them|those|the price|the stock) back|un-?hide it|(?:mark|set) (?:it|that|them|those) as (?:not |un)shipped)${END}$`)

/** The cards that wait for a press, by what they do. */
export type JobKind = NonNullable<JobCardProps['undo']>['kind']
/** The card a message names: "cancel the coupon" is never about the shipment beside it. */
export const kindNamed = (text: string): JobKind | null =>
  /\bcoupon\b/i.test(text) ? 'new-coupon' : /\b(?:shipping|shipment)\b/i.test(text) ? 'ship-orders' : /\bprice\b/i.test(text) ? 'edit-product'
    : /\bdraft\b/i.test(text) ? 'new-draft' : /\btransfer\b|\b(?:the|that|this) move\b/i.test(text) ? 'move-stock' : /\bstock\b/i.test(text) ? 'change-stock' : null

/** Whether a card is of the kind that was named: "the stock change" is said of a move as well. */
export const isOfKind = (card: Pick<JobCardProps, 'button' | 'undo'>, kind: JobKind): boolean => {
  const own = (card.undo ?? card.button?.act)?.kind
  return own === kind || (kind === 'change-stock' && own === 'move-stock')
}

/**
 * What a short message means to the card above it: "yes" and "do it" ask to press its button, "cancel that" drops it,
 * and once it is done "undo that" takes it back. A person presses the button all the same. Null when it is about something else.
 */
export function saidToCard(text: string, card: Pick<JobCardProps, 'state' | 'button' | 'undo'>): 'press' | 'drop' | 'undo' | null {
  const said = text.toLowerCase().replace(/[’`]/g, "'").replace(/[.!?]+/g, ' ').replace(/\s+/g, ' ').replace(/ ,/g, ',').trim()
  const kind = kindNamed(said)
  if (kind && !isOfKind(card, kind)) return null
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
