// What a job shows before anything happens, as plain data: it is kept in the conversation and drawn by
// DvJobCard on every surface. Pure types and the two rules a kept card needs.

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
  undo?: { kind: 'new-coupon'; promotionId: number } | { kind: 'ship-orders'; orders: Array<{ orderId: number; number: string }> }
}

/** A card of a conversation that is opened again: a change nobody confirmed is not confirmed from memory. */
export function settleJob(card: JobCardProps): void {
  if (card.state === 'open' && card.button?.does === 'confirm') card.state = 'closed'
  delete card.undo
}
