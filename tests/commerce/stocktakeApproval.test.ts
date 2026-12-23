// A count sent for approval (src/commerce/stocktake.ts, src/stores/stockLedger.ts): its figures are fixed,
// selling goes on, and approving corrects the stock by what the count found, once and never twice.
// The stores import each other with '@/', so the resolve hook is registered first.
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
const { nextTick } = await import('vue')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useRbacStore } = await import('@/stores/useRbac')
const { canPost, canSubmit, conflicts, difference, impact, largestFirst, linesToPost, openLines, overlappingCounts, readCountSheet } = await import('../../src/commerce/stocktake.ts')

const AT = 'loc-bondi'
const CAP = 'pos-CAP-001-NVY'
const TEE = 'pos-TEE-001-BLK-M'
const TOTE = 'pos-BAG-LTH-BLK'
const SNEAKER = 'pos-SNEAK-A1-WHT-10'

function load() {
  setActivePinia(createPinia())
  return useCommerceStore()
}
type Store = ReturnType<typeof load>
const stock = (store: Store, id: string, at = AT) => store.inventoryById.get(id)!.stockByLocation[at]!
const line = (store: Store, id: string) => store.stocktakes[0]!.lines.find((l) => l.id === id)!
const held = (store: Store) => conflicts(store.stocktakes[0]!, store.inventoryById, store.stockHistory).map((l) => l.id)

const PRICES: Record<string, number> = { [CAP]: 35, [TEE]: 39, [TOTE]: 249, [SNEAKER]: 159 }
function sell(store: Store, id: string, qty: number) {
  const total = PRICES[id]! * qty
  return store.addPosOrder({ locationId: AT, registerId: 'reg-bondi-1', staffId: 'assoc-1', total, tender: 'card', itemCount: qty, lines: [{ sku: id.slice(4), name: id, qty, price: PRICES[id]! }] })
}

/** A count of `counted` (units over or under what the system has), submitted by Ben. */
function submitted(counted: Record<string, number>, note = '') {
  memory.clear()
  const store = load()
  const rows = Object.keys(counted).map((id) => store.inventoryById.get(id)!)
  const id = store.startStocktake(rows, AT, 'Selected SKUs', false, 'Ben')
  const take = store.stocktakes[0]!
  for (const l of take.lines) l.counted = l.expected + counted[l.id]!
  take.note = note
  take.status = 'In review'
  assert.equal(store.submitStocktake(id, 'Ben'), true)
  return { store, id, take }
}

test('submitting fixes the count and changes no stock; approving needs a reason and corrects it once', () => {
  const { store, id, take } = submitted({ [CAP]: -3, [TEE]: 0 })
  const cap = stock(store, CAP)
  assert.equal(take.status, 'Awaiting approval')
  assert.deepEqual([take.submitted!.by, openLines(take).length, store.stockHistory.length], ['Ben', 0, 0])
  assert.equal(store.submitStocktake(id, 'Ben'), false, 'it is already waiting')
  assert.equal(store.postStocktake(id, 'Ana'), false, 'no reason yet')
  take.note = 'Shrinkage'
  assert.equal(store.postStocktake(id, 'Ana'), true)
  assert.equal(stock(store, CAP), cap - 3)
  assert.deepEqual([take.status, take.reviewer, take.submitted!.by], ['Completed', 'Ana', 'Ben'])
  assert.equal(store.postStocktake(id, 'Ana'), false)
  assert.equal(stock(store, CAP), cap - 3)
})

test('sales, returns, voids and transfers while it waits stay; the difference comes on top', () => {
  const { store, id, take } = submitted({ [CAP]: -3, [TEE]: 2, [TOTE]: 0 }, 'Shrinkage')
  const before = { cap: stock(store, CAP), tee: stock(store, TEE), tote: stock(store, TOTE) }
  sell(store, CAP, 4)
  const back = sell(store, CAP, 2)
  store.refundPosOrder(back.id, { units: [1], restockAt: AT, staffId: 'assoc-1' })
  store.voidPosOrder(sell(store, TEE, 1).id)
  store.transferStock(TEE, 'loc-soho', 5, AT, 'Ana')
  sell(store, TOTE, 1)
  assert.deepEqual(held(store), [])
  assert.equal(store.postStocktake(id, 'Ana'), true)
  assert.deepEqual([stock(store, CAP), stock(store, TEE), stock(store, TOTE)], [before.cap - 5 - 3, before.tee - 5 + 2, before.tote - 1])
  assert.equal(take.status, 'Completed')
})

test('a correction by hand while it waits needs a recount: it may already hold what the count found', () => {
  const { store, id } = submitted({ [CAP]: -3, [TEE]: -1 }, 'Shrinkage')
  store.adjustStock(CAP, stock(store, CAP) - 3, AT, 'Sam', 'Recount')
  assert.deepEqual(held(store), [CAP])
  const tee = stock(store, TEE)
  assert.equal(store.postStocktake(id, 'Ana'), false)
  assert.equal(stock(store, TEE), tee, 'and nothing of it is posted')
})

test('a new total typed in while it waits needs a recount, whatever its reason; an amount that came in does not', () => {
  const typed = submitted({ [CAP]: -3 }, 'Shrinkage')
  typed.store.adjustStock(CAP, stock(typed.store, CAP) + 2, AT, 'Sam', 'Received shipment', undefined, true)
  assert.deepEqual(held(typed.store), [CAP])
  assert.equal(typed.store.postStocktake(typed.id, 'Ana'), false)
  // Counted again and back to where it was: the three are on the shelf after all.
  typed.store.adjustStock(CAP, stock(typed.store, CAP) - 2, AT, 'Sam', 'Recount', undefined, true)
  assert.deepEqual(held(typed.store), [CAP])

  const added = submitted({ [CAP]: -3 }, 'Shrinkage')
  const had = stock(added.store, CAP)
  added.store.adjustStock(CAP, had + 5, AT, 'Sam', 'Received shipment')
  assert.equal(added.store.postStocktake(added.id, 'Ana'), true)
  assert.equal(stock(added.store, CAP), had + 5 - 3)
})

test('a web order for more than there is anywhere holds a count that found some, at any location', () => {
  memory.clear()
  const store = load()
  const product = store.products.find((p) => p.channelIds?.includes('northfold-demo') && p.detail?.variantsList.length)!
  const variant = product.detail!.variantsList[0]!
  variant.stock = { 'Oxford Warehouse': 3, 'Bondi Junction': 2 }
  const row = store.inventory.find((r) => r.id.endsWith(`:${variant.id}`) && r.id.includes(`-${product.id}-`))!
  assert.equal(row.stockByLocation[AT], 2)
  const id = store.startStocktake([row], AT, 'Selected SKUs', false, 'Ben')
  const take = store.stocktakes[0]!
  take.lines[0]!.counted = 5
  take.note = 'Found'
  take.status = 'In review'
  store.submitStocktake(id, 'Ben')
  store.createCheckoutOrder({
    placing: true, id: 990001, orderNumber: '#990001', date: '2026-12-23', channelId: 'northfold-demo', salesChannel: 'Northfold (demo)', shipsFrom: 'Oxford Warehouse',
    customer: { name: 'Ava Brown', email: 'ava.brown@example.com', address: { line1: '200 Market Street', city: 'San Francisco', region: 'CA', postalCode: '94105', country: 'United States' } },
    lineItems: [{ product: product.name, sku: variant.sku, qty: 7, price: '10.00', productId: product.id, variantId: variant.id }],
    shipping: '0.00', total: '70.00', currency: 'USD',
    payment: { provider: 'stripe', paymentId: 'pay_990001', paymentStatus: 'Paid', paymentMethod: 'Visa' }, timeline: [{ text: 'Order placed', date: '2026-12-23' }],
  })
  assert.equal(stock(store, row.id), 0)
  assert.deepEqual(held(store), [row.id])
  assert.equal(store.postStocktake(id, 'Ana'), false)
})

test('selling more than the system had needs a recount, before or after it is submitted', () => {
  // Bondi has 0 sneakers on record and 3 on the shelf: one sells and the system has none to take.
  const { store, id } = submitted({ [SNEAKER]: 3, [CAP]: 0 }, 'Found')
  assert.equal(stock(store, SNEAKER), 0)
  sell(store, SNEAKER, 1)
  assert.deepEqual(held(store), [SNEAKER])
  assert.equal(store.postStocktake(id, 'Ana'), false)
  assert.equal(store.askForRecount(id, [SNEAKER], 'Ana', ''), true)
  line(store, SNEAKER).counted = 2
  assert.deepEqual(held(store), [])
  sell(store, SNEAKER, 1)
  assert.deepEqual(held(store), [SNEAKER], 'counted, not submitted yet')
})

test('finding units the system lacked is not in the way by itself', () => {
  const { store, id } = submitted({ [SNEAKER]: 3 }, 'Found in the back room')
  assert.equal(store.postStocktake(id, 'Ana'), true)
  assert.equal(stock(store, SNEAKER), 3)
})

test('a difference that would leave less than nothing needs a recount', () => {
  const { store, id } = submitted({ [TOTE]: -2 }, 'Missing')
  sell(store, TOTE, 1)
  assert.deepEqual(held(store), [TOTE])
  assert.equal(store.postStocktake(id, 'Ana'), false)
  assert.equal(stock(store, TOTE), 1)
})

test('a recount opens only the lines asked for, keeps what they said, and leaves the rest as submitted', () => {
  const { store, id, take } = submitted({ [CAP]: -3, [TEE]: -1, [TOTE]: 0 }, 'Shrinkage')
  const start = { cap: stock(store, CAP), tee: stock(store, TEE) }
  sell(store, TEE, 2)
  sell(store, CAP, 1)
  assert.equal(store.askForRecount(id, [], 'Ana', ''), false)
  assert.equal(store.askForRecount(id, [CAP], 'Ana', ' Check the back shelf '), true)
  assert.deepEqual([take.status, take.recount!.by, take.recount!.message], ['In progress', 'Ana', 'Check the back shelf'])
  assert.deepEqual(openLines(take).map((l) => l.id), [CAP])
  assert.deepEqual(held(store), [], 'the tee that sold is not in the way')
  const cap = line(store, CAP)
  assert.deepEqual([cap.expected, cap.counted], [start.cap - 1, null])
  assert.deepEqual(cap.earlier!.map((e) => [e.expected, e.counted]), [[start.cap, start.cap - 3]])
  // Sells before anyone gets to it: what is expected follows, with no fuss.
  sell(store, CAP, 1)
  assert.equal(line(store, CAP).expected, start.cap - 2)
  line(store, CAP).counted = start.cap - 2
  take.status = 'In review'
  assert.equal(canSubmit(take, store.inventoryById, store.stockHistory), true)
  assert.equal(store.submitStocktake(id, 'Ben'), true)
  assert.equal(take.recount, undefined)
  assert.equal(store.postStocktake(id, 'Ana'), true)
  assert.deepEqual([stock(store, CAP), stock(store, TEE)], [start.cap - 2, start.tee - 2 - 1])
})

test('a waiting count keeps its items: no second count of them can start', () => {
  const { store } = submitted({ [CAP]: -1 }, 'Shrinkage')
  const row = store.inventoryById.get(CAP)!
  assert.equal(overlappingCounts(store.stocktakes, AT, [row]).length, 1)
  assert.equal(store.startStocktake([row], AT, 'Selected SKUs', false, 'Sam'), '')
})

test('a product deleted while it waits is left out, and the rest can still be approved', () => {
  memory.clear()
  const store = load()
  const product = store.products.find((p) => !p.channelIds?.length && !p.detail?.variantsList?.length && p.inventory > 5)!
  const row = store.inventory.find((r) => r.id === `product-${product.id}-${product.sku}`)!
  const at = row.locationId
  const other = store.inventory.find((r) => r.id !== row.id && r.id.startsWith('product-') && (r.stockByLocation[at] ?? 0) > 2)!
  const id = store.startStocktake([row, other], at, 'Selected SKUs', false, 'Ben')
  const take = store.stocktakes[0]!
  for (const l of take.lines) l.counted = l.expected - 1
  take.note = 'Shrinkage'
  take.status = 'In review'
  store.submitStocktake(id, 'Ben')
  const had = other.stockByLocation[at]!
  store.deleteProduct(product.id)
  assert.equal(canPost(take, store.inventoryById, store.stockHistory), true)
  assert.equal(store.postStocktake(id, 'Ana'), true)
  assert.equal(stock(store, other.id, at), had - 1)
  assert.deepEqual(take.lines.map((l) => l.leftOut), [true, undefined], 'and it says so')
})

test('a closed count keeps its figures when a product it posted is deleted later', () => {
  memory.clear()
  const store = load()
  const [a, b] = store.products.filter((p) => !p.channelIds?.length && !p.detail?.variantsList?.length && p.inventory > 5)
  const rows = [a!, b!].map((p) => store.inventoryById.get(`product-${p.id}-${p.sku}`)!)
  const at = rows[0]!.locationId
  store.adjustStock(rows[1]!.id, 9, at, 'Sam', 'Correction')
  const id = store.startStocktake(rows.map((r) => store.inventoryById.get(r.id)!), at, 'Selected SKUs', false, 'Ben')
  const take = store.stocktakes[0]!
  for (const l of take.lines) l.counted = l.expected - 2
  take.note = 'Shrinkage'
  take.status = 'In review'
  store.submitStocktake(id, 'Ben')
  assert.equal(store.postStocktake(id, 'Ana'), true)
  const said = impact(linesToPost(take, store.inventoryById))
  assert.deepEqual([said.differences, said.missing.units], [2, 4])
  store.deleteProduct(b!.id)
  assert.deepEqual(impact(linesToPost(take, store.inventoryById)), said)
})

test('a cancelled count keeps its figures too, less a product that was already gone', () => {
  memory.clear()
  const store = load()
  const [a, b] = store.products.filter((p) => !p.channelIds?.length && !p.detail?.variantsList?.length && p.inventory > 5)
  const rows = [a!, b!].map((p) => store.inventoryById.get(`product-${p.id}-${p.sku}`)!)
  const id = store.startStocktake(rows, rows[0]!.locationId, 'Selected SKUs', false, 'Ben')
  const take = store.stocktakes[0]!
  for (const l of take.lines) l.counted = l.expected + 1
  take.status = 'In review'
  store.submitStocktake(id, 'Ben')
  store.deleteProduct(b!.id)
  const said = impact(linesToPost(take, store.inventoryById))
  assert.equal(said.differences, 1)
  assert.equal(store.cancelStocktake(id, 'Ana'), true)
  assert.deepEqual(impact(linesToPost(take, store.inventoryById)), said)
  assert.equal(store.cancelStocktake(id, 'Ana'), false)
})

test('a kit made from its parts is left out of a count: its stock is what the parts make', () => {
  memory.clear()
  const store = load()
  const parts = store.products.filter((p) => !p.channelIds?.length && !p.detail?.variantsList?.length && p.inventory > 20).slice(0, 2)
  const kit = { ...structuredClone(JSON.parse(JSON.stringify(parts[0]!))), id: 990001, sku: 'KIT-1', name: 'Commuter kit', type: 'kit' as const,
    components: parts.map((p) => ({ productId: p.id, name: p.name, sku: p.sku, qty: 1, price: p.price, inStock: p.inventory })) }
  store.products.push(kit)
  const row = store.inventory.find((r) => r.sku === 'KIT-1')!
  assert.equal(row.fromParts, true)
  const part = store.inventoryById.get(`product-${parts[0]!.id}-${parts[0]!.sku}`)!
  assert.ok(store.startStocktake([row, part], part.locationId, 'Selected SKUs', false, 'Ben'))
  assert.deepEqual(store.stocktakes[0]!.lines.map((l) => l.id), [part.id])
  assert.equal(store.startStocktake([row], 'loc-soho', 'Selected SKUs', false, 'Ben'), '', 'nothing else to count')
})

test('a count sheet for the whole count, during a recount: blank rows pass, a row that is not part of it is named', () => {
  const { store, id, take } = submitted({ [CAP]: -1, [TEE]: 0 }, 'Shrinkage')
  store.askForRecount(id, [CAP], 'Ana', '')
  const changes = readCountSheet('SKU,Counted\nCAP-001-NVY,4\nTEE-001-BLK-M,', take.lines)
  assert.deepEqual([...changes].map(([l, n]) => [l.id, n]), [[CAP, 4]])
  assert.throws(() => readCountSheet('SKU,Counted\nCAP-001-NVY,4\nTEE-001-BLK-M,7', take.lines), /Row 3 is not part of this recount/)
  // Two stock rows with one SKU (a store on another's theme): the one being recounted is meant.
  const twin = { ...line(store, TEE), id: 'twin', sku: 'CAP-001-NVY' }
  assert.deepEqual([...readCountSheet('SKU,Counted\nCAP-001-NVY,4', [twin, ...take.lines])].map(([l]) => l.id), [CAP])
  assert.equal([...readCountSheet('SKU,Counted\nTEE-001-BLK-M,\nCAP-001-NVY,4', [...take.lines, { ...line(store, TEE), id: 'other' }])].length, 1, 'two that are not, both blank')
})

test('it all survives a reload, and a count from before approval is read as it was', async () => {
  const { store, id } = submitted({ [CAP]: -3, [TEE]: 0 }, 'Shrinkage')
  sell(store, CAP, 1)
  const cap = stock(store, CAP)
  await nextTick()
  const again = load()
  assert.equal(again.stocktakes[0]!.status, 'Awaiting approval')
  assert.deepEqual(held(again), [])
  assert.equal(again.postStocktake(id, 'Ana'), true)
  assert.equal(stock(again, CAP), cap - 3)

  const saved = JSON.parse(memory.get('mp.commerce.inventory.v1')!)
  saved.counts = [{ id: 'ST-1001', location: AT, scope: 'Selected SKUs', blind: false, status: 'In review', owner: 'Ben', started: '2026-12-22T09:00:00.000Z', note: 'Damaged', lines: [{ id: TEE, sku: TEE.slice(4), name: 'Tee', expected: stock(again, TEE), counted: stock(again, TEE) - 1 }] }]
  memory.set('mp.commerce.inventory.v1', JSON.stringify(saved))
  const old = load()
  const tee = stock(old, TEE)
  assert.equal(line(old, TEE).cost, 12, 'it has a value now')
  assert.equal(old.postStocktake('ST-1001', 'Ana'), true)
  assert.equal(stock(old, TEE), tee - 1)
})

test('differences in units and value: missing and found apart, what has no cost price said and listed first', () => {
  const l = (id: string, expected: number, counted: number, cost?: number) => ({ id, sku: id, name: id, expected, counted, cost })
  const lines = [l('same', 5, 5, 10), l('small', 10, 9, 4), l('big', 6, 4, 92), l('found', 1, 3, 20), l('unpriced', 40, 30)]
  assert.deepEqual(impact(lines), { differences: 4, missing: { units: 13, value: 188 }, found: { units: 2, value: 40 }, unpriced: 10 })
  assert.deepEqual(largestFirst(lines).map((x) => x.id), ['unpriced', 'big', 'found', 'small', 'same'])
  assert.equal(difference(l('x', 3, 1)), -2)
})

test('approving is a permission: the people who could post still can, a Stock Counter cannot', () => {
  setActivePinia(createPinia())
  const rbac = useRbacStore()
  const may = (roleId: string) => rbac.roles.find((r) => r.id === roleId)!.permissionIds.includes('commerce.inventory.manage')
  assert.deepEqual(['role-platform-admin', 'role-mcc-admin', 'role-mcc-store-ops', 'role-mcc-stock-counter'].map(may), [true, true, true, false])
  assert.ok(rbac.effectivePermissions(rbac.currentUserId).has('commerce.inventory.manage'), 'the owner can')
})
