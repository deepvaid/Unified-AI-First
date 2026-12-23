import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const window = new EventTarget()
setMaxListeners(0, window)
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, String(value)) },
    removeItem: (key: string) => { memory.delete(key) },
    key: (index: number) => [...memory.keys()][index] ?? null,
    get length() { return memory.size },
    clear: () => memory.clear(),
  },
  window,
})

const { createPinia, setActivePinia } = await import('pinia')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { nextTick } = await import('vue')
const { scan, splitScan, undoScan, conflicts, progress, totalUnits, MULTIPLE_MATCHES } = await import('../../src/commerce/stocktake.ts')

function load() {
  setActivePinia(createPinia())
  return useCommerceStore()
}
const location = 'loc-bondi'
const sku = 'pos-BAG-LTH-BLK'

test('blind draft, explicit zero, review, one-time posting and reload share register balances', async () => {
  memory.clear()
  let store = load()
  const row = store.inventoryById.get(sku)!
  assert.equal(row.stockByLocation[location], 2)
  const id = store.startStocktake([row], location, 'Selected SKUs', true, 'Counter')
  const draft = store.stocktakes[0]!
  assert.equal(progress(draft.lines).complete, false)
  assert.ok(scan(draft.lines, 'not a SKU'))
  assert.equal(typeof scan(draft.lines, row.sku.toLowerCase()), 'object')
  assert.equal(draft.lines[0]!.counted, 1)
  assert.equal(store.postStocktake(id, 'Reviewer'), false)
  await nextTick()
  store = load()
  const take = store.stocktakes[0]!
  assert.equal(take.lines[0]!.counted, 1)
  take.status = 'In review'
  take.lines[0]!.counted = 0
  assert.equal(store.postStocktake(id, 'Reviewer'), false)
  take.note = 'Damaged'
  assert.equal(store.postStocktake(id, 'Reviewer'), true)
  assert.equal(store.postStocktake(id, 'Reviewer'), false)
  await nextTick()
  store = load()
  assert.equal(store.inventoryById.get(sku)!.inventory, row.inventory - 2)
  assert.equal(store.inventoryById.get(sku)!.stockByLocation[location], 0)
  assert.equal(store.stockHistory.length, 1)
  assert.equal(store.stockHistory[0]!.reference, id)
})

test('transfers conserve units and stale counts cannot partially overwrite a movement', () => {
  memory.clear()
  const store = load()
  const row = store.inventoryById.get(sku)!
  const other = store.inventoryById.get('pos-CAP-001-NVY')!
  const id = store.startStocktake([other, row], location, 'Cycle count', false, 'Counter')
  const take = store.stocktakes[0]!
  take.status = 'In review'
  take.note = 'Checked'
  for (const line of take.lines) line.counted = line.expected + 1
  for (const qty of [-1, 0, 1.2, 3, NaN]) assert.equal(store.transferStock(sku, 'loc-soho', qty, location, 'Manager'), false)
  assert.equal(store.transferStock(sku, 'loc-soho', 1, location, 'Manager'), true)
  assert.equal(store.inventoryById.get(sku)!.inventory, row.inventory)
  assert.equal(conflicts(take, store.inventoryById).length, 1)
  assert.equal(store.postStocktake(id, 'Reviewer'), false)
  assert.equal(store.inventoryById.get(other.id)!.inventory, other.inventory)
  assert.equal(store.stockHistory.length, 2)
})

test('inventory reflects catalogue, storefront variant totals and per-location balances', async () => {
  memory.clear()
  const store = load()
  assert.equal(store.inventoryById.size, store.inventory.length)
  for (const row of store.inventory) assert.equal(totalUnits(row.stockByLocation), row.inventory)
  const row = store.inventory.find(r => r.sku === 'SKU-10000')!
  assert.equal(store.adjustStock(row.id, 22, location, 'Manager', 'Return'), true)
  assert.equal(store.products.find(p => p.sku === row.sku)!.inventory, 22)
  const p = store.products.find(p => p.detail?.variantsList.some(v => v.manageInventory && v.stock['Oxford Warehouse']))!
  const v = p.detail!.variantsList.find(v => v.manageInventory && v.stock['Oxford Warehouse'])!
  const variant = store.inventory.find(r => r.sku === v.sku)!
  const before = p.inventory
  assert.equal(store.adjustStock(variant.id, 6, location, 'Manager', 'Delivery'), true)
  assert.equal(v.stock['Bondi Junction'], 6)
  assert.equal(p.inventory, before + 6)
  await nextTick()
  const again = load()
  assert.equal(again.inventoryById.get(row.id)!.inventory, 22)
  assert.equal(again.inventoryById.get(variant.id)!.stockByLocation[location], 6)
})

test('scanner CSV is atomic, rejects duplicate and invalid rows, and distinguishes zero from blank', async () => {
  const { readCountSheet, snapshot } = await import('../../src/commerce/stocktake.ts')
  const store = load()
  const lines = snapshot([store.inventoryById.get(sku)!, store.inventoryById.get('pos-CAP-001-NVY')!], location)
  const csv = 'SKU,Counted\nBAG-LTH-BLK,0\n'
  const result = readCountSheet(csv + 'CAP-001-NVY,', lines)
  assert.equal(result.size, 1)
  assert.equal(result.get(lines[0]!), 0)
  for (const bad of ['BAG-LTH-BLK,3', 'CAP-001-NVY,-1', 'CAP-001-NVY,1.5', 'other,1']) {
    assert.throws(() => readCountSheet(csv + bad, lines))
  }
  assert.equal(lines[0]!.counted, null)
})

test('a register sale during counting requires recount and void restores only physical units once', () => {
  memory.clear()
  const store = load()
  const row = store.inventoryById.get(sku)!
  const id = store.startStocktake([row], location, 'Selected SKUs', false, 'Counter')
  const take = store.stocktakes[0]!
  take.lines[0]!.counted = 2
  take.status = 'In review'
  const sale = store.addPosOrder({ locationId: location, registerId: 'reg-bondi-1', staffId: 'Cashier',
    total: 100, tender: 'cash', itemCount: 3, lines: [{ sku: row.sku, name: row.name, qty: 3, price: 100 / 3 }] })
  assert.equal(store.inventoryById.get(sku)!.stockByLocation[location], 0)
  assert.equal(store.postStocktake(id, 'Reviewer'), false)
  store.voidPosOrder(sale.id)
  store.voidPosOrder(sale.id)
  assert.equal(store.inventoryById.get(sku)!.stockByLocation[location], 2)
  assert.deepEqual(store.stockHistory.map(move => move.reason), ['Register void', 'Sold 1 more than in stock. Recount it.', 'Register sale'])
})

test('only overlapping open counts at the same location block starting a new stocktake', async () => {
  memory.clear()
  let store = load()
  const row = store.inventoryById.get(sku)!
  const other = store.inventoryById.get('pos-CAP-001-NVY')!
  const start = (rows: typeof store.inventory, site = location) =>
    store.startStocktake(rows, site, 'Selected SKUs', false, 'Counter', ' Front window ')
  const id = start([row])
  assert.ok(id)
  await nextTick()
  store = load()
  const first = store.stocktakes[0]!
  assert.equal(first.name, 'Front window')
  assert.equal(start([other, row]), '')
  assert.ok(start([row], 'loc-soho'))
  assert.ok(start([other]))
  first.status = 'In review'
  assert.equal(start([row]), '')
  first.status = 'Cancelled'
  assert.ok(start([row]))
  store.stocktakes[0]!.status = 'Completed'
  assert.ok(start([row]))
})

test('undoing scanner input restores blanks and explicit zeros, and protects later edits', () => {
  const line = { id: sku, name: 'Tote', sku: 'BAG-LTH-BLK', counted: null as number | null, expected: 2 }
  for (const before of [null, 0, 3]) {
    line.counted = before
    const first = scan([line], ' bag-lth-blk ')
    const second = scan([line], line.sku)
    assert.ok(typeof first !== 'string' && typeof second !== 'string')
    assert.equal(undoScan(first), false)
    assert.equal(undoScan(second), true)
    assert.equal(undoScan(first), true)
    assert.equal(line.counted, before)
    assert.equal(progress([line]).complete, before !== null)
  }
  assert.equal(typeof scan([line, { ...line }], line.sku), 'string')
  assert.equal(line.counted, 3)
})

test('every product has a valid barcode, the same on each load and shared only with the same SKU', () => {
  memory.clear()
  const rows = load().inventory
  const skuOf = new Map<string, string>()
  for (const { barcode, sku } of rows) {
    // GTIN-13 in the GS1 restricted range (20-29), so never a real product's.
    assert.match(barcode, /^2\d{12}$/)
    assert.equal([...barcode].reduce((sum, digit, i) => sum + Number(digit) * (i % 2 ? 3 : 1), 0) % 10, 0, barcode)
    assert.equal(skuOf.get(barcode) ?? sku, sku, `${barcode} is on two SKUs`)
    skuOf.set(barcode, sku)
  }
  assert.deepEqual(load().inventory.map(r => r.barcode), rows.map(r => r.barcode))
  // Hallonvik's products print their GTIN on the product page.
  assert.equal(rows.find(r => r.sku === 'HV-31101')?.barcode, '2736400031112')
})

test('a scan matches a barcode or a SKU, adds one each time and never guesses', () => {
  const line = { id: 'a', name: 'Tote', sku: 'BAG-LTH-BLK', barcode: '2715156169867', counted: null as number | null, expected: 2 }
  const other = { id: 'b', name: 'Cap', sku: 'CAP-001-NVY', barcode: '2701385291479', counted: null as number | null, expected: 5 }
  for (const code of [line.barcode, ' 2715156169867 ', 'bag-lth-blk']) assert.equal(typeof scan([line, other], code), 'object')
  assert.equal(line.counted, 3)
  assert.equal(other.counted, null)
  for (const code of ['', '9300000000017', '271515616986', 'undefined']) assert.equal(scan([line, { ...other, barcode: undefined }], code), 'Not in this count.')
  // The same barcode on two rows, or one row's SKU that is another row's barcode.
  assert.equal(scan([line, { ...other, barcode: line.barcode }], line.barcode), MULTIPLE_MATCHES)
  assert.equal(scan([line, { ...other, sku: line.barcode }], line.barcode), MULTIPLE_MATCHES)
  assert.equal(line.counted, 3)
})

test('a scan that lands in a quantity field is never part of the quantity', () => {
  const lines = [{ id: 'a', name: 'Tote', sku: 'BAG-LTH-BLK', barcode: '2715156169867', counted: null, expected: 2 }]
  assert.deepEqual(splitScan(' 12 ', lines), { typed: '12', code: '' })
  assert.deepEqual(splitScan('', lines), { typed: '', code: '' })
  assert.deepEqual(splitScan('1.5', lines), { typed: '1.5', code: '' })
  assert.deepEqual(splitScan('2715156169867', lines), { typed: '', code: '2715156169867' })
  assert.deepEqual(splitScan('122715156169867', lines), { typed: '12', code: '2715156169867' })
  assert.deepEqual(splitScan('3bag-lth-blk', lines), { typed: '3', code: 'BAG-LTH-BLK' })
  assert.deepEqual(splitScan('9300000000017', lines), { typed: '', code: '9300000000017' })
})

test('a count saved before products had barcodes can be scanned by barcode', async () => {
  memory.clear()
  let store = load()
  const row = store.inventoryById.get(sku)!
  store.startStocktake([row], location, 'Selected SKUs', false, 'Counter')
  await nextTick()
  const key = 'mp.commerce.inventory.v1'
  memory.set(key, memory.get(key)!.replace(`"barcode":"${row.barcode}",`, ''))
  assert.ok(!memory.get(key)!.includes(row.barcode))
  store = load()
  const { lines } = store.stocktakes[0]!
  assert.equal(typeof scan(lines, row.barcode), 'object')
  assert.equal(lines[0]!.counted, 1)
})

test('Commerce cancellation reverses a register deduction once and receipt references survive reload', async () => {
  memory.clear()
  const store = load()
  const payload = { locationId: location, registerId: 'reg-bondi-1', staffId: 'Cashier',
    total: 249, tender: 'cash' as const, itemCount: 1, lines: [{ sku: 'BAG-LTH-BLK', name: 'Tote', qty: 1, price: 249 }] }
  const first = store.addPosOrder(payload)
  assert.ok(first.pos?.rungAt)
  assert.equal(store.inventoryById.get(sku)!.stockByLocation[location], 1)
  store.cancelOrders([first.id])
  store.cancelOrder(first.id)
  store.refundPosOrder(first.id)
  assert.equal(first.paymentStatus, 'Voided')
  assert.equal(first.lineItems[0]!.status, 'Cancelled')
  assert.equal(store.inventoryById.get(sku)!.stockByLocation[location], 2)
  assert.equal(store.stockHistory.length, 2)
  await nextTick()

  const restored = load()
  const next = restored.addPosOrder(payload)
  assert.notEqual(next.orderNumber, first.orderNumber)
  assert.equal(restored.stockHistory[0]!.reference, next.orderNumber)
  restored.refundPosOrder(next.id)
  restored.refundPosOrder(next.id)
  restored.cancelOrder(next.id)
  assert.equal(next.paymentStatus, 'Refunded')
  assert.equal(next.timeline.filter(event => event.text.startsWith('Refund of')).length, 1)
})
