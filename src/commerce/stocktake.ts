export type Balances = Record<string, number>
export interface InventoryItem {
  id: string
  name: string
  sku: string
  category: string
  locationId: string
  inventory: number
  incoming: number
  stockByLocation: Balances
  status: string
  /** The product's picture, in the variant's colour where it has one. */
  imageUrl?: string
}
export interface CountLine {
  id: string
  sku: string
  name: string
  expected: number
  counted: number | null
}
export interface Stocktake {
  id: string
  name?: string
  location: string
  scope: string
  blind: boolean
  status: 'In progress' | 'In review' | 'Completed' | 'Cancelled'
  lines: CountLine[]
  started: string
  owner: string
  closed?: string
  reviewer?: string
  imports?: { fileName: string; rowsChanged: number; user: string; at: string }[]
  note: string
}
export interface Movement {
  at: string
  actor: string
  sku: string
  name: string
  location: string
  before: number
  after: number
  reason: string
  reference?: string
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
  return rows.map(({ id, sku, name, stockByLocation }) => ({
    id, sku, name, expected: stockByLocation[location] ?? 0, counted: null,
  }))
}

// Only one open count may reconcile a given balance at this location.
export function overlappingCounts(counts: Stocktake[], location: string, rows: InventoryItem[]) {
  const ids = new Set(rows.map(row => row.id))
  return counts.filter(t => t.location === location && (t.status === 'In progress' || t.status === 'In review')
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

// Check every line before posting any of them, including zeroes and unchanged counts.
export function conflicts(take: Stocktake, rows: Map<string, InventoryItem>) {
  return take.lines.filter(line => {
    const row = rows.get(line.id)
    return !row || row.sku !== line.sku || (row.stockByLocation[take.location] ?? 0) !== line.expected
  })
}

export function canPost(take: Stocktake, rows: Map<string, InventoryItem>) {
  const summary = progress(take.lines)
  return take.status === 'In review' && summary.complete && (!summary.differences || !!take.note.trim())
    && new Set(take.lines.map(l => l.id)).size === take.lines.length && !conflicts(take, rows).length
}

export interface ScanReceipt {
  line: CountLine
  before: number | null
  after: number
}

// A keyboard scanner sends the SKU followed by Enter. Never guess between stores.
export function scan(lines: CountLine[], input: string): string | ScanReceipt {
  const matches = lines.filter(line => line.sku.toLowerCase() === input.trim().toLowerCase())
  if (!input.trim() || !matches.length) return 'SKU outside this count.'
  if (matches.length > 1) return 'Multiple matches. Enter the quantity on the correct row.'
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
    const matches = lines.filter(l => l.sku.toLowerCase() === code)
    const line = matches[0]
    if (!code || !line || matches.length !== 1) throw new Error(`Row ${i + 2} needs a unique SKU in this stocktake.`)
    const value = fields![3]!.trim()
    if (!value) return
    if (!/^\d+$/.test(value) || !validUnits(Number(value))) throw new Error(`Row ${i + 2} needs a whole number of units, 0 or more.`)
    if (updates.has(line)) throw new Error(`Duplicate count on row ${i + 2}.`)
    updates.set(line, Number(value))
  })
  if (!updates.size) throw new Error('No quantities found. Fill in the Counted column.')
  return updates
}
