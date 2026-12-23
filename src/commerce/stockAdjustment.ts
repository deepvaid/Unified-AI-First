// Stock changed by hand, outside a stocktake. Whoever can approve changes it at once. Anyone else
// adds stock at once and sends what they take off for approval: one item, kept among the stocktakes
// (`kind: 'adjustment'`), that changes nothing until it is approved. It has two answers, approve and
// decline, and whoever sent it can withdraw it. Pure, so node:test runs it.

import { isOpen, submit, type InventoryItem, type Movement, type Stocktake } from './stocktake.ts'

const TAKE_OFF = ['Damaged', 'Lost or stolen']
const ADD = ['Received shipment', 'Customer return']
const EITHER = ['Recount', 'Correction']
/** The reasons that fit a change of this many units: a delivery never takes stock off, damage never adds any. */
export const reasonsFor = (change: number) => [...(change > 0 ? [] : TAKE_OFF), ...(change < 0 ? [] : ADD), ...EITHER]
/** The reasons left while a count or a request has the item: goods came in, which leaves its figures standing. */
export const ADD_REASONS: readonly string[] = ADD

/** Whom to ask: "Ana", "Ana or Ben", "Ana, Ben or Cy". Three names are enough to find one. */
export function anyOf(names: readonly string[], nobody = 'a manager'): string {
  const [last, ...rest] = names.slice(0, 3).reverse()
  if (!last) return nobody
  return rest.length ? `${rest.reverse().join(', ')} or ${last}` : last
}

export const isAdjustment = (take: Pick<Stocktake, 'kind'>) => take.kind === 'adjustment'

/** What an item is in the middle of at a location, if anything: an open count, or a request that is waiting. */
export const heldBy = (counts: Stocktake[], id: string, location: string) => counts
  .find((take) => isOpen(take) && take.location === location && take.lines.some((line) => line.id === id))

/** Why units cannot be taken off here on request, or null. */
export function requestProblem(counts: Stocktake[], row: InventoryItem | undefined, location: string, qty: number, reason: string): string | null {
  if (!row || !location) return 'Choose an item and a location.'
  if (row.fromParts) return 'This kit is made from its parts. Adjust the parts instead.'
  if (!Number.isSafeInteger(qty) || qty < 0 || qty >= (row.stockByLocation[location] ?? 0)) return 'Enter fewer units than there are now, 0 or more.'
  if (!reason) return 'Choose a reason.'
  return heldBy(counts, row.id, location) ? 'This item is already being counted, or waiting for approval.' : null
}

/** The request itself: `qty` is what would be left. `movements` is how many the stock history has by now. */
export function adjustmentRequest(id: string, row: InventoryItem, location: string, qty: number, by: string, reason: string, comment: string, at: string, movements: number): Stocktake {
  const take: Stocktake = {
    id, kind: 'adjustment', name: row.name, location, scope: 'Adjustment', blind: false, owner: by, started: at, status: 'In review', note: reason,
    lines: [{ id: row.id, sku: row.sku, barcode: row.barcode, name: row.name, cost: row.cost, expected: row.stockByLocation[location] ?? 0, counted: qty }],
    ...(comment.trim() ? { comment: comment.trim() } : {}),
  }
  submit(take, by, at, movements)
  return take
}

/** The units a request takes off. */
export const unitsOff = (take: Stocktake) => (take.lines[0] ? take.lines[0].expected - (take.lines[0].counted ?? 0) : 0)

export type AdjustmentStatus = 'Awaiting approval' | 'Approved' | 'Declined' | 'Withdrawn'
/** Closed by the person who sent it, without a word of approval: they took it back. */
export function adjustmentStatus(take: Stocktake): AdjustmentStatus {
  if (isOpen(take)) return 'Awaiting approval'
  if (take.status === 'Completed') return 'Approved'
  return take.reviewer === take.submitted?.by ? 'Withdrawn' : 'Declined'
}

/** The last change to the item there before the request, for whoever judges it: stock added an hour earlier tells a story. */
export function changeBefore(take: Stocktake, history: Movement[]): Movement | undefined {
  const line = take.lines[0]
  if (!line) return undefined
  return history.slice(history.length - (line.settled ?? history.length)).find((move) => move.item === line.id && move.location === take.location)
}
