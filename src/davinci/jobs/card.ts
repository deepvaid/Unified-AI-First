// What a job shows before anything happens, as plain data: it is kept in the conversation and drawn by
// DvJobCard on every surface. Pure types and the two rules a kept card needs.

import { localDateKey } from '../../utils/localDate.ts'
import { shipAsked } from './ship.ts'
import type { Parcel } from '../../commerce/fulfillment.ts'
import type { ProductChange } from '../../commerce/productChange.ts'
import type { DraftOrderInput, PromotionInput } from '../../stores/useCommerce.ts'
import type { SmsCampaign } from '../../stores/useSms.ts'
import type { SegmentBuilderModel } from '../../segments/model.ts'
import type { TicketDraft } from '../../service/drafts.ts'
import type { TicketPriority, TicketStatus } from '../../service/model.ts'
import type { CampaignKind } from './campaigns.ts'

/** Whom a card is about: looked up again when its button is pressed, and it is not pressed for another number of people. */
export type Audience = { name: string } & (
  | { of: 'segment' | 'list'; id: number }
  /** By their status, or everyone who has bought something. */
  | { of: 'all' | 'buyers' | 'Subscribed' | 'Unsubscribed' | 'Bounced' | 'Spam' }
  /** Everyone who fits a description. `estimate`: of a segment that was drafted, which holds subscribed contacts only. */
  | { of: 'rules'; model: SegmentBuilderModel; estimate?: number }
  /** Everyone who has it. */
  | { of: 'tag'; tag: string }
  | { of: 'person'; id: number }
  /** In at least one of them, in every one of them, or in the first and not in the others. */
  | { of: 'any' | 'both' | 'but'; all: Audience[] })

export type TextDraftInput = Omit<SmsCampaign, 'id' | 'status' | 'sent' | 'delivered' | 'clicks' | 'changedAt'>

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
  /** Stops each of them. `was`: how it stood, so that Undo puts it back. */
  | { kind: 'pause-campaigns'; of: Array<{ kind: CampaignKind; id: number; name: string; was: { status: string; sentDate: string | null } }> }
  | { kind: 'new-text'; input: TextDraftInput }
  /** `count`: how many it is put on, or taken off. */
  | { kind: 'tag-contacts'; who: Audience; tag: string; on: boolean; count: number; print: string }
  | { kind: 'export-contacts'; who: Audience; count: number; print: string }
  /** `was`: how each stood. One that stands otherwise when the button is pressed is left alone. `agent`: a full name, or "" for nobody. */
  | { kind: 'change-tickets'; to: { agent?: string; status?: TicketStatus; priority?: TicketPriority }; of: Array<{ id: number; number: string; was: { assignee: string; status: TicketStatus; priority: TicketPriority } }> }
  /** Puts it in the ticket's reply box, where a person sends it. `since`: the last message it knew of. `isFromOrder`: what it says is the order's, and has to be so still. */
  | { kind: 'ticket-reply'; ticketId: number; number: string; text: string; since: number; isFromOrder?: true }
  /** `was`: the subscription as it stood, whole: another one when the button is pressed is left alone, and Undo puts this one back. `to`: the day of a move. */
  | { kind: 'change-subscription'; what: 'skip' | 'pause' | 'resume' | 'move'; id: string; number: string; was: string; to?: string }
  /** Opens the invitation with these filled in. They are handed over in the app, and are never part of an address. */
  | { kind: 'open-invite'; emails: string[]; roleIds: string[] }
  /** The page finishes it, with the form filled in. */
  | { kind: 'open-order'; orderId: number; start?: 'refund' | 'cancel'; amount?: number }
  /** The answer to the question above the card, as a request in full. */
  | { kind: 'answer'; request: string; productId?: number }
  | { kind: 'open-page'; routeName: 'Subscribers' | 'SubscriptionDetail' | 'WholesaleApplications' | 'WholesaleApplicationDetail' | 'TradeInvoices' | 'SettingsUsersPermissions' | 'Tickets' | 'TicketDetail' | 'GetStarted' | 'Inventory' | 'Products' | 'ProductNew' | 'ProductEdit' | 'SalesOrders' | 'SalesChannelDetail' | 'CreateDraftOrder' | 'EditDraftOrder' | 'Journeys' | 'JourneyBuilder' | 'JourneyReports' | 'EmailCampaigns' | 'CreateEmailCampaign' | 'CreateAbCampaign' | 'CampaignReport' | 'CampaignReports' | 'SmsCampaigns' | 'CreateSmsCampaign' | 'AllContacts' | 'Billing'; params?: Record<string, string>; query?: Record<string, string> }

export interface JobRow {
  label: string
  value: string
  /** The value now, when the job changes it. */
  was?: string
}

export interface JobStatus {
  status: string
  /** MpStatusChip's own type. */
  type: 'order' | 'payment' | 'fulfillment' | 'coupon' | 'stock' | 'campaign' | 'ticket' | 'priority' | 'subscription' | 'application' | 'invoice' | 'general'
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

/** Two campaigns or journeys side by side, with the figures of their own reports. */
export interface JobComparison {
  columns: Array<{ title: string; subtitle: string; act: JobAct }>
  /** `best`: the column that did better; none where neither did, or where more is not better. */
  rows: Array<{ label: string; values: string[]; best?: number }>
}

/** What somebody wrote on a ticket. */
export interface JobBubble {
  author: string
  time: string
  body: string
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
  /** The first of the order's products, or of the tickets that were found, and how many more there are. */
  products?: JobProduct[]
  more?: number
  coupon?: JobCoupon
  /** A text message as a phone shows it, or a reply to a customer (`isReply`). */
  message?: string
  isReply?: true
  bubbles?: JobBubble[]
  compare?: JobComparison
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
    /** `stamps`: what each of them held once it was paused. Another mark says that somebody has worked on it since. */
    | { kind: 'pause-campaigns'; day: string; stamps: string[] }
    | { kind: 'new-text'; day: string; id: number }
    /** `change`: what was really put on or taken off (src/segments/tagChanges.ts). */
    | { kind: 'tag-contacts'; day: string; change: string }
    | { kind: 'change-tickets'; day: string }
    /** `made`: the subscription as the button left it. */
    | { kind: 'change-subscription'; day: string; made: string }
    /** `before`: what was in the reply box. `made`: what the box held with the reply in it: anything else has been worked on since. */
    | { kind: 'ticket-reply'; day: string; before: TicketDraft | null; made: string }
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
const CARD = '(?:it|that(?: one)?|this(?: one)?|them|these|those|all(?: of (?:it|them))?|everything|(?:the |that |this )?(?:shipping|shipment|coupon|card|price(?: change)?|stock(?: change| move)?|move|transfer|draft(?: order)?|text(?: message)?|sms|tags?|reply|answer|tickets?|export|download|file|pause|change|request))'
const IT = `(?: ${CARD})?`
const END = '(?:[, ]+(?:please|now|then|again|thanks|thank you|for now|instead|(?:it\'s |that\'s )?(?:the )?wrong (?:one|order|orders|number)))*'
const PRESSES = new RegExp(`^${LEAD}(?:yes|yeah|yep|yup|ok|okay|sure|approved?${IT}|(?:i )?confirm(?:ed)?${IT}|do (?:it|that|so|them)|go (?:ahead(?: and do it)?|for it)|proceed|(?:create|save|change) (?:it|the coupon|coupon|the price|the draft|it as a draft)|(?:press|click|tap|hit|push)(?: on)? (?:it|that|the (?:blue )?button|confirm|yes)|(?:(?:that|it|this)(?:'s| is| looks) |looks |sounds )(?:right|correct|good|fine|perfect))${END}$`)
const DROPS = new RegExp(`^${LEAD}(?:no|nope|nah|no thanks|never ?mind|not (?:now|yet)|don't(?: do${IT})?|leave (?:it|that|them)|(?:cancel|forget|drop|scrap|stop|discard|dismiss)${IT})${END}$`)
const TAKES_BACK = new RegExp(`^${LEAD}(?:(?:undo|revert|reverse|cancel|unship|un-?mark)${IT}|undo the change|(?:take|bring|put|move|change|set) (?:it|that|them|those|the price|the stock) back|un-?hide it|(?:mark|set) (?:it|that|them|those) as (?:not |un)shipped|(?:resume|un-?pause|re-?start|re-?activate|activate|un-?tag)${IT}|(?:turn|switch|put|start) (?:it|that|them|those) (?:(?:back )?on|again|back on again))${END}$`)
/** The verb of the card itself, said once more under it: "stop it" of a journey that waits to be paused is no "no". "Pause everything" asks for more. */
const SAYS_ITS_VERB: Partial<Record<JobAct['kind'], RegExp>> = {
  'pause-campaigns': new RegExp(`^(?!.*\\b(?:everything|all)\\b(?! of (?:them|these|those)))${LEAD}(?:(?:pause|stop|halt|hold|disable)${IT}|(?:turn|switch) (?:it|that|them) off|put (?:it|that|them) on hold)${END}$`),
  'tag-contacts': new RegExp(`^${LEAD}(?:un-?)?tag${IT}${END}$`),
  'ticket-reply': new RegExp(`^${LEAD}(?:put${IT} (?:in|into) (?:the |my )?(?:reply )?box|(?:use|insert|add)${IT}(?: to (?:the |my )?(?:ticket|reply))?)${END}$`),
  'export-contacts': new RegExp(`^${LEAD}(?:export|download)${IT}${END}$`),
}
/** "Pause it" under a card that pauses. Under one that skips a delivery, that is another change. */
const SUBSCRIPTION_VERB = { skip: 'skip|leave out', pause: 'pause|suspend', resume: 'resume|restart|un-?pause', move: 'move|reschedule' } as const

/** "Close it" under a card that closes the ticket. Under one that assigns it, that is another change. */
const ticketVerb = (to: object): RegExp | undefined => {
  const keys = Object.keys(to)
  return keys.length !== 1 ? undefined : 'agent' in to ? new RegExp(`^${LEAD}(?:re-?)?assign${IT}${END}$`) : 'status' in to && to.status === 'Closed' ? new RegExp(`^${LEAD}(?:close|resolve|solve)${IT}${END}$`) : undefined
}

/** The cards that wait for a press, by what they do. */
export type JobKind = NonNullable<JobCardProps['undo']>['kind']
/** The card a message names: "cancel the coupon" is never about the shipment beside it. */
export const kindNamed = (text: string): JobKind | null =>
  /\b(?:reply|answer)\b/i.test(text) ? 'ticket-reply' : /\bsubscription\b/i.test(text) ? 'change-subscription' : /\bcoupon\b/i.test(text) ? 'new-coupon' : /\b(?:shipping|shipment)\b/i.test(text) ? 'ship-orders' : /\bprice\b/i.test(text) ? 'edit-product'
    : /\b(?:text(?: message)?|sms)\b/i.test(text) ? 'new-text' : /\btags?\b/i.test(text) ? 'tag-contacts'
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
  if ((card.button.act.kind === 'change-tickets' ? ticketVerb(card.button.act.to) : card.button.act.kind === 'change-subscription' ? new RegExp(`^${LEAD}(?:${SUBSCRIPTION_VERB[card.button.act.what]})${IT}${END}$`) : SAYS_ITS_VERB[card.button.act.kind])?.test(said)) return 'press'
  if (DROPS.test(said)) return 'drop'
  if (PRESSES.test(said) || said === card.button.label.toLowerCase()) return 'press'
  // "Mark it as shipped" under the card that waits to do just that.
  const ship = card.button.act.kind === 'ship-orders' ? shipAsked(text, true) : null
  const same = ship && !ship.carrier && !ship.noCarrier && !ship.tracking && !ship.except && !ship.unclear && !ship.also
    && (!ship.orders ? !/\b(?:orders?|another)\b/i.test(text) : ship.orders.by === 'shown' && !ship.orders.first && !ship.orders.nth && !ship.orders.count)
  return same ? 'press' : null
}
