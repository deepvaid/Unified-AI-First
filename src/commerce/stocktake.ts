export type Balances = Record<string, number>
export interface InventoryItem {
  id: string
  /** The product it is stock of. Absent on a row only the register sells. */
  productId?: number
  name: string
  sku: string
  barcode: string
  category: string
  locationId: string
  inventory: number
  incoming: number
  stockByLocation: Balances
  status: string
  /** What one costs the shop. Absent: no cost price on file. */
  cost?: number
  /** A kit made from its parts: its stock is what they still make, so there is nothing of its own to count. */
  fromParts?: true
  /** The product's picture, in the variant's colour where it has one. */
  imageUrl?: string
}
export interface CountLine {
  id: string
  sku: string
  barcode?: string
  name: string
  expected: number
  counted: number | null
  /** What one cost the shop when the count began. Absent: no cost price on file. */
  cost?: number
  /** Submitted for approval: how many stock movements there were by then. From there its figures are fixed, and its difference stands while selling goes on. */
  settled?: number
  /** More of it sold than the system had, so what the count found no longer adds up. */
  oversold?: true
  /** A count that found it all there was approved while this waited. */
  recounted?: true
  /** Its product was gone when the count was posted, so it was not. */
  leftOut?: true
  /** What earlier submissions said, oldest first, for whoever approves. */
  earlier?: { expected: number; counted: number; at: string }[]
}
export interface Stocktake {
  id: string
  /** One item somebody took off by hand and may not approve themselves (stockAdjustment.ts). Absent: a count. */
  kind?: 'adjustment'
  name?: string
  location: string
  scope: string
  blind: boolean
  status: 'In progress' | 'In review' | 'Awaiting approval' | 'Completed' | 'Cancelled'
  lines: CountLine[]
  started: string
  owner: string
  closed?: string
  reviewer?: string
  imports?: { fileName: string; rowsChanged: number; user: string; at: string }[]
  note: string
  /** Who sent it for approval, the last time it was. */
  submitted?: { by: string; at: string }
  /** The approver asked for some lines to be counted again, until it is submitted again. */
  recount?: { by: string; at: string; message: string }
  /** An adjustment: what the sender added to their reason (`note`), and what the approver said on declining it. */
  comment?: string
  answer?: string
  /** The account someone signed up for that it was made in. Absent: the demo company's. */
  accountId?: string
}
export interface Movement {
  at: string
  /** The stock item (`InventoryItem.id`). Absent on one from before this was kept. */
  item?: string
  /** Someone typed how many there are, so it may already hold what a count found. */
  counted?: true
  actor: string
  sku: string
  name: string
  location: string
  before: number
  after: number
  reason: string
  reference?: string
  /** As on a stocktake. */
  accountId?: string
}

export function stockStatus(n: number) {
  return n === 0 ? 'Out of Stock' : n < 20 ? 'Low Stock' : 'In Stock'
}
export function validUnits(n: unknown): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0
}
export const totalUnits = (balances: Balances) => Object.values(balances).reduce((sum, n) => sum + n, 0)

export function transfer(balances: Balances, from: string, to: string, qty: number): Balances | null {
  const onHand = balances[from] ?? 0
  if (!from || !to || from === to || !validUnits(qty) || !qty || qty > onHand) return null
  return { ...balances, [from]: onHand - qty, [to]: (balances[to] ?? 0) + qty }
}

export function snapshot(rows: InventoryItem[], location: string): CountLine[] {
  return rows.map(({ id, sku, barcode, name, cost, stockByLocation }) => ({
    id, sku, barcode, name, cost, expected: stockByLocation[location] ?? 0, counted: null,
  }))
}

export const isOpen = (take: Stocktake) => take.status !== 'Completed' && take.status !== 'Cancelled'

// Only one open count may reconcile a given balance at this location. A request to take units off is
// no reason not to count: nothing has come off yet, and whichever is approved first holds the other.
export function overlappingCounts(counts: Stocktake[], location: string, rows: InventoryItem[]) {
  const ids = new Set(rows.map(row => row.id))
  return counts.filter(t => t.location === location && isOpen(t) && t.kind !== 'adjustment'
    && t.lines.some(line => ids.has(line.id)))
}

export function progress(lines: CountLine[]) {
  let done = 0, differences = 0, gain = 0, loss = 0
  for (const line of lines) {
    if (!validUnits(line.counted)) continue
    done++
    const delta = line.counted - line.expected
    if (delta) differences++
    if (delta > 0) gain += delta
    else loss -= delta
  }
  return { done, differences, gain, loss, complete: !!done && done === lines.length }
}

/** The lines still to be counted or changed: all of them, or the ones a recount was asked for. */
export const openLines = (take: Stocktake) => take.lines.filter(line => line.settled === undefined)

type Rows = Map<string, InventoryItem>
/** The product was deleted, or its SKU changed: there is no stock record left to correct. */
export const isGone = (line: CountLine, rows: Rows) => rows.get(line.id)?.sku !== line.sku
/**
 * What posting covers. A submitted line whose product has gone since is left out, not in the way. Once it
 * is closed, a count covers what it covered then, whatever has happened to its products.
 */
export const linesToPost = (take: Stocktake, rows: Rows) => take.lines.filter(line => (isOpen(take)
  ? line.settled === undefined || !isGone(line, rows)
  : !line.leftOut))

/** Units found (above 0) or missing (below 0). */
export const difference = (line: CountLine) => (line.counted ?? line.expected) - line.expected

/** Movements of real goods. A correction by hand is not one, nor is any new total typed in: either may already hold what the count found. */
const GOODS_MOVED = new Set(['Register sale', 'Register return', 'Register void', 'Web order', 'Web order cancelled', 'Transfer', 'Received shipment', 'Customer return'])

/** The mark on a change that takes the one before it back. */
export const UNDONE = 'Undo'
/** What happened to a submitted line's stock since, newest first. A change that was taken back at once left everything as it was. */
const since = (line: CountLine, location: string, history: Movement[]) => {
  const moves = history.slice(0, history.length - (line.settled ?? history.length)).filter(move => move.item === line.id && move.location === location)
  for (let i = moves.length - 2; i >= 0; i--) {
    const [undo, move] = [moves[i]!, moves[i + 1]]
    if (move && undo.reference === UNDONE && undo.before === move.after && undo.after === move.before) moves.splice(i, 2)
  }
  return moves
}

/** What sales, returns, transfers and deliveries did to a submitted line's stock since. */
export function movedSince(line: CountLine, location: string, history: Movement[]) {
  return since(line, location, history).filter(move => !move.counted && GOODS_MOVED.has(move.reason))
    .reduce((units, move) => units + move.after - move.before, 0)
}

// Check every line before posting any of them, including zeroes and unchanged counts.
// A line being counted has to match stock now. A submitted one carries its difference past the goods
// that moved since, so it is only in the way when something else changed its stock, or when taking
// the difference off would leave less than nothing.
export function conflicts(take: Stocktake, rows: Rows, history: Movement[] = []) {
  return linesToPost(take, rows).filter(line => {
    const now = rows.get(line.id)?.stockByLocation[take.location] ?? 0
    if (line.oversold || line.recounted) return true
    if (line.settled === undefined) return isGone(line, rows) || now !== line.expected
    // Someone counted it again, even if their figures end where they began.
    if (since(line, take.location, history).some(move => move.counted)) return true
    return now !== line.expected + movedSince(line, take.location, history) || now + difference(line) < 0
  })
}

const readyToClose = (take: Stocktake, rows: Rows, history: Movement[]) => progress(take.lines).complete
  && new Set(take.lines.map(l => l.id)).size === take.lines.length && !conflicts(take, rows, history).length
  // A count goes on without a product that has gone. A request is about that one product.
  && (take.kind !== 'adjustment' || linesToPost(take, rows).length > 0)

export function canSubmit(take: Stocktake, rows: Rows, history: Movement[] = []) {
  return take.status === 'In review' && readyToClose(take, rows, history)
}

export function canPost(take: Stocktake, rows: Rows, history: Movement[] = []) {
  return (take.status === 'In review' || take.status === 'Awaiting approval') && readyToClose(take, rows, history)
    && (!progress(linesToPost(take, rows)).differences || !!take.note.trim())
}

/** Sends a reviewed count for approval. Its figures are fixed from here. */
export function submit(take: Stocktake, by: string, at: string, movements: number) {
  for (const line of openLines(take)) line.settled = movements
  take.status = 'Awaiting approval'
  take.submitted = { by, at }
  delete take.recount
}

/** Opens lines to be counted again from the stock there now. What was submitted for them is kept for the approver. */
export function reopen(take: Stocktake, lines: CountLine[], rows: Rows) {
  for (const line of lines) {
    if (line.settled !== undefined && line.counted !== null) {
      line.earlier = [...(line.earlier ?? []), { expected: line.expected, counted: line.counted, at: take.submitted?.at ?? '' }]
    }
    line.expected = rows.get(line.id)?.stockByLocation[take.location] ?? 0
    line.counted = null
    delete line.settled
    delete line.oversold
    delete line.recounted
  }
  take.status = 'In progress'
}

// ── What the differences are worth ───────────────────────────────

/** A difference at cost price: below 0 is missing. Null: not counted, or no cost price on file. */
export const lineValue = (line: CountLine) => (line.counted === null || line.cost === undefined ? null : Math.round(difference(line) * line.cost * 100) / 100)

export interface Impact {
  /** SKUs that differ. */
  differences: number
  missing: { units: number; value: number }
  found: { units: number; value: number }
  /** Units that differ and have no cost price, so they are in no value. */
  unpriced: number
}

export function impact(lines: CountLine[]): Impact {
  const total: Impact = { differences: 0, missing: { units: 0, value: 0 }, found: { units: 0, value: 0 }, unpriced: 0 }
  for (const line of lines) {
    const units = difference(line)
    if (!units) continue
    const side = units < 0 ? total.missing : total.found
    const value = lineValue(line)
    total.differences++
    side.units += Math.abs(units)
    if (value === null) total.unpriced += Math.abs(units)
    else side.value = Math.round((side.value + Math.abs(value)) * 100) / 100
  }
  return total
}

/** The differences worth looking at first: the ones nobody has priced, then by value. Lines that match come last, as they were. */
export function largestFirst(lines: CountLine[]) {
  const weight = (line: CountLine) => (!difference(line) ? -1 : Math.abs(lineValue(line) ?? Infinity))
  return [...lines].sort((a, b) => (weight(b) === weight(a) ? Math.abs(difference(b)) - Math.abs(difference(a)) : weight(b) - weight(a)))
}

export interface ScanReceipt {
  line: CountLine
  before: number | null
  after: number | null
}

export const MULTIPLE_MATCHES = 'Multiple matches. Enter the quantity on the correct row.'

// A keyboard scanner sends the barcode or SKU followed by Enter. Never guess between stores.
export function scan(lines: CountLine[], input: string): string | ScanReceipt {
  const code = input.trim().toLowerCase()
  const matches = lines.filter(line => line.sku.toLowerCase() === code || line.barcode === code)
  if (!code || !matches.length) return 'Not in this count.'
  if (matches.length > 1) return MULTIPLE_MATCHES
  const line = matches[0]!
  const next = (line.counted ?? 0) + 1
  if (!validUnits(next)) return 'Quantity is too large.'
  const before = line.counted
  line.counted = next
  return { line, before, after: next }
}

export function undoScan(receipt: ScanReceipt) {
  if (receipt.line.counted !== receipt.after) return false
  receipt.line.counted = receipt.before
  return true
}

// A scanner types into whichever field has focus, so a scan can land in a quantity or search
// field, after whatever was typed there. A code of this count at the end, or digits as long as
// a barcode, is that scan and never part of what was typed.
export function splitScan(input: string, lines: CountLine[]) {
  const text = input.trim()
  if (/^\d{0,7}$/.test(text)) return { typed: text, code: '' }
  const code = lines.flatMap(line => [line.sku, line.barcode ?? ''])
    .filter(c => c && text.toLowerCase().endsWith(c.toLowerCase()))
    .sort((a, b) => b.length - a.length)[0] ?? (/^\d+$/.test(text) ? text : '')
  return { typed: text.slice(0, text.length - code.length), code }
}

// A scanner sheet contains absolute counts. Validate the whole file before
// changing the draft, so an unknown or duplicated code never partly imports.
export function readCountSheet(text: string, lines: CountLine[]) {
  const rows = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/)
  if (!/^sku\s*,\s*counted$/i.test(rows.shift() ?? '')) throw new Error('Use the two column headers SKU,Counted.')
  const updates = new Map<CountLine, number>()
  rows.forEach((raw, i) => {
    if (!raw.trim()) return
    const fields = /^(?:"((?:[^"]|"")*)"|([^",]*)),([^,]*)$/.exec(raw.trim())
    const code = (fields?.[1]?.replace(/""/g, '"') ?? fields?.[2] ?? '').trim().toLowerCase()
    // A SKU can be on two lines, one of them not part of this recount.
    const all = lines.filter(l => l.sku.toLowerCase() === code)
    const open = all.filter(l => l.settled === undefined)
    const matches = open.length ? open : all.slice(0, 1)
    const line = matches[0]
    if (!code || !line || matches.length !== 1) throw new Error(`Row ${i + 2} needs a unique SKU in this stocktake.`)
    const value = fields![3]!.trim()
    if (!value) return
    if (line.settled !== undefined) throw new Error(`Row ${i + 2} is not part of this recount.`)
    if (!/^\d+$/.test(value) || !validUnits(Number(value))) throw new Error(`Row ${i + 2} needs a whole number of units, 0 or more.`)
    if (updates.has(line)) throw new Error(`Duplicate count on row ${i + 2}.`)
    updates.set(line, Number(value))
  })
  if (!updates.size) throw new Error('No quantities found. Fill in the Counted column.')
  return updates
}
