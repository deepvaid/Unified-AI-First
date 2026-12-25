// What a job shows before anything happens, as plain data: it is kept in the conversation and drawn by
// DvJobCard on every surface. Pure types and the two rules a kept card needs.

import type { PromotionInput } from '../../stores/useCommerce.ts'

/** What the button does. Everything it needs is in it: the card is acted on as it was read, or not at all. */
export type JobAct =
  | { kind: 'new-coupon'; input: PromotionInput }
  /** The page finishes it, with the form filled in. */
  | { kind: 'open-order'; orderId: number; start?: 'refund' | 'cancel'; amount?: number }
  | { kind: 'open-page'; routeName: 'Inventory' | 'ProductEdit' | 'SalesOrders'; params?: Record<string, string> }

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
}

/** One of several things found, each opened on its own. */
export interface JobItem {
  id: string
  title: string
  subtitle: string
  statuses: JobStatus[]
  act: JobAct
}

export interface JobCardProps {
  icon: string
  title: string
  subtitle?: string
  statuses?: JobStatus[]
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
  undo?: { kind: 'new-coupon'; promotionId: number }
}

/** A card of a conversation that is opened again: a change nobody confirmed is not confirmed from memory. */
export function settleJob(card: JobCardProps): void {
  if (card.state === 'open' && card.button?.does === 'confirm') card.state = 'closed'
  delete card.undo
}
