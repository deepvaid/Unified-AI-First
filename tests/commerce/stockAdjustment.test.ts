// Stock taken off by hand by someone who cannot approve it (src/commerce/stockAdjustment.ts and
// src/stores/stockLedger.ts): nothing changes until it is approved, and the same units never come
// off twice. What a product's own form does to stock is in productFormStock.test.ts.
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
const { canPost, conflicts, impact, overlappingCounts } = await import('../../src/commerce/stocktake.ts')
const { adjustmentStatus, anyOf, changeBefore, heldBy, reasonsFor, requestProblem, unitsOff } = await import('../../src/commerce/stockAdjustment.ts')

const AT = 'loc-bondi'
const CAP = 'pos-CAP-001-NVY'
const TEE = 'pos-TEE-001-BLK-M'

function load(fresh = true) {
  if (fresh) memory.clear()
  setActivePinia(createPinia())
  return useCommerceStore()
}
type Store = ReturnType<typeof load>
const stock = (store: Store, id: string, at = AT) => store.inventoryById.get(id)!.stockByLocation[at]!
const take = (store: Store, id: string) => store.stocktakes.find((t) => t.id === id)!
const ready = (store: Store, id: string) => canPost(take(store, id), store.inventoryById, store.stockHistory)
/** Ben asks to take `units` off. */
function ask(store: Store, units: number, item = CAP, reason = 'Damaged', comment = '') {
  const id = store.requestAdjustment(item, stock(store, item) - units, AT, 'Ben', reason, comment)
  assert.ok(id)
  return id
}
function sell(store: Store, id: string, qty: number, price = 35) {
  return store.addPosOrder({ locationId: AT, registerId: 'reg-bondi-1', staffId: 'assoc-1', total: price * qty, tender: 'card', itemCount: qty, lines: [{ sku: id.slice(4), name: id, qty, price }] })
}
/** A count of one item at Bondi, submitted by Ben, that found `delta`. */
function countOne(store: Store, delta: number, note = 'Shrinkage', item = CAP) {
  const id = store.startStocktake([store.inventoryById.get(item)!], AT, 'Selected SKUs', false, 'Ben')
  assert.ok(id)
  const count = take(store, id)
  count.lines[0]!.counted = count.lines[0]!.expected + delta
  count.note = note
  count.status = 'In review'
  assert.equal(store.submitStocktake(id, 'Ben'), true)
  return id
}

test('a request changes no stock; approving takes the units off once, with its reason, in Movements', () => {
  const store = load()
  const before = stock(store, CAP)
  const id = ask(store, 2, CAP, 'Damaged', '  Strap torn  ')
  assert.deepEqual([stock(store, CAP), store.stockHistory.length], [before, 0])
  assert.deepEqual([adjustmentStatus(take(store, id)), unitsOff(take(store, id)), take(store, id).comment], ['Awaiting approval', 2, 'Strap torn'])
  assert.equal(impact(take(store, id).lines).missing.units, 2)
  assert.equal(store.postStocktake(id, 'Ana'), true)
  assert.equal(stock(store, CAP), before - 2)
  const move = store.stockHistory[0]!
  assert.deepEqual([move.before, move.after, move.reason, move.reference, move.actor], [before, before - 2, 'Damaged', id, 'Ana'])
  assert.equal(store.postStocktake(id, 'Ana'), false, 'once only')
  assert.equal(adjustmentStatus(take(store, id)), 'Approved')
})

test('sales while it waits stay sold', () => {
  const store = load()
  const before = stock(store, CAP)
  const id = ask(store, 2)
  sell(store, CAP, 3)
  assert.equal(ready(store, id), true)
  store.postStocktake(id, 'Ana')
  assert.equal(stock(store, CAP), before - 5)
})

test('declining and withdrawing leave stock alone, and read as what they were', () => {
  const store = load()
  const before = stock(store, CAP)
  const declined = ask(store, 2)
  store.cancelStocktake(declined, 'Ana', ' Check the back room ')
  assert.deepEqual([adjustmentStatus(take(store, declined)), take(store, declined).answer], ['Declined', 'Check the back room'])
  const withdrawn = ask(store, 3)
  store.cancelStocktake(withdrawn, 'Ben')
  assert.deepEqual([adjustmentStatus(take(store, withdrawn)), take(store, withdrawn).answer], ['Withdrawn', undefined])
  assert.deepEqual([stock(store, CAP), store.stockHistory.length], [before, 0])
  assert.notEqual(declined, withdrawn)
})

test('what cannot be sent: more than there is, none, no reason, a kit made from parts, an item already held', () => {
  const store = load()
  const now = stock(store, CAP)
  for (const [qty, reason] of [[now, 'Damaged'], [now + 1, 'Damaged'], [-1, 'Damaged'], [1.5, 'Damaged'], [now - 1, '']] as const) {
    assert.equal(store.requestAdjustment(CAP, qty, AT, 'Ben', reason), '', `${qty} ${reason}`)
  }
  assert.equal(store.requestAdjustment('no-such-item', 0, AT, 'Ben', 'Damaged'), '')
  const row = store.inventoryById.get(CAP)!
  assert.match(requestProblem([], { ...row, fromParts: true }, AT, now - 1, 'Damaged')!, /made from its parts/)
  const id = ask(store, 1)
  assert.equal(heldBy(store.stocktakes, CAP, AT)?.id, id)
  assert.equal(store.requestAdjustment(CAP, now - 2, AT, 'Ben', 'Damaged'), '', 'one at a time')
  assert.ok(store.requestAdjustment(CAP, stock(store, CAP, 'loc-soho') - 1, 'loc-soho', 'Ben', 'Damaged'), 'another location is its own')
  store.cancelStocktake(id, 'Ben')
  const count = store.startStocktake([row], AT, 'Selected SKUs', false, 'Ben')
  assert.equal(store.requestAdjustment(CAP, now - 1, AT, 'Ben', 'Damaged'), '', 'the count will find it')
  assert.equal(heldBy(store.stocktakes, CAP, AT)?.id, count)
})

test('a waiting request never stops a count from starting', () => {
  const store = load()
  ask(store, 1)
  const rows = store.inventory.filter((row) => row.category === 'Retail POS')
  assert.deepEqual(overlappingCounts(store.stocktakes, AT, rows), [])
  assert.ok(store.startStocktake(rows, AT, 'Retail POS', false, 'Ana'))
})

test('a request and a count of the same missing units take them off once, whichever is approved first', () => {
  for (const reason of ['Damaged', 'Customer return']) {
    const first = load()
    const before = stock(first, CAP)
    let id = ask(first, 3, CAP, reason)
    let count = countOne(first, -3, reason)
    assert.equal(first.postStocktake(id, 'Ana'), true)
    assert.equal(ready(first, count), false, `${reason}: the count waits for a recount`)
    assert.equal(first.postStocktake(count, 'Ana'), false)
    assert.equal(stock(first, CAP), before - 3)

    const second = load()
    id = ask(second, 3, CAP, reason)
    count = countOne(second, -3, reason)
    assert.equal(second.postStocktake(count, 'Ana'), true)
    assert.equal(ready(second, id), false, `${reason}: the request can only be declined`)
    assert.equal(second.postStocktake(id, 'Ana'), false)
    assert.equal(stock(second, CAP), before - 3)
  }
})

test('stock corrected by hand while it waits: it can only be declined, never counted again', () => {
  const store = load()
  const id = ask(store, 2)
  store.adjustStock(CAP, stock(store, CAP) - 2, AT, 'Ana', 'Damaged')
  assert.equal(conflicts(take(store, id), store.inventoryById, store.stockHistory).length, 1)
  assert.equal(store.postStocktake(id, 'Ana'), false)
  assert.equal(store.askForRecount(id, [CAP], 'Ana', ''), false)
  assert.equal(take(store, id).status, 'Awaiting approval')
  assert.equal(store.cancelStocktake(id, 'Ana', 'Already done'), true)
})

test('a delivery or a return booked in while it waits is no correction', () => {
  const store = load()
  const before = stock(store, CAP)
  const id = ask(store, 2)
  store.adjustStock(CAP, before + 5, AT, 'Ben', 'Received shipment')
  assert.equal(store.postStocktake(id, 'Ana'), true)
  assert.equal(stock(store, CAP), before + 3)
})

test('a request whose product is gone cannot be approved for nothing', () => {
  const store = load()
  const row = store.inventory.find((item) => item.id.startsWith('product-') && !item.fromParts && item.stockByLocation[item.locationId]! > 2)!
  const id = store.requestAdjustment(row.id, row.stockByLocation[row.locationId]! - 2, row.locationId, 'Ben', 'Damaged')
  assert.ok(id)
  store.deleteProduct(Number(row.id.split('-')[1]))
  assert.equal(ready(store, id), false)
  assert.equal(store.postStocktake(id, 'Ana'), false)
  assert.equal(store.cancelStocktake(id, 'Ana'), true)
})

test('the approver sees the last change before the request, not one after it', () => {
  const store = load()
  const before = stock(store, CAP)
  assert.equal(changeBefore(take(store, ask(store, 1, TEE)), store.stockHistory), undefined)
  store.adjustStock(CAP, before + 5, AT, 'Ben', 'Correction')
  const id = ask(store, 8)
  sell(store, CAP, 1)
  const change = changeBefore(take(store, id), store.stockHistory)!
  assert.deepEqual([change.before, change.after, change.reason, change.actor], [before, before + 5, 'Correction', 'Ben'])
})

test('the reasons fit the change: a delivery never takes stock off, damage never adds any', () => {
  assert.deepEqual(reasonsFor(-1), ['Damaged', 'Lost or stolen', 'Recount', 'Correction'])
  assert.deepEqual(reasonsFor(1), ['Received shipment', 'Customer return', 'Recount', 'Correction'])
  assert.equal(new Set(reasonsFor(0)).size, 6)
})

test('whom to ask reads as a sentence, however many can approve', () => {
  assert.deepEqual([[], ['Ana'], ['Ana', 'Ben'], ['Ana', 'Ben', 'Cy'], ['Ana', 'Ben', 'Cy', 'Di']].map((names) => anyOf(names)), ['a manager', 'Ana', 'Ana or Ben', 'Ana, Ben or Cy', 'Ana, Ben or Cy'])
})

test('a request is still there after a reload, and a stocktake kept before this is still a stocktake', async () => {
  const store = load()
  const id = ask(store, 2, CAP, 'Lost or stolen', 'Not on the rail')
  await nextTick()
  const again = load(false)
  assert.deepEqual([adjustmentStatus(take(again, id)), take(again, id).comment], ['Awaiting approval', 'Not on the rail'])
  assert.equal(again.postStocktake(id, 'Ana'), true)
  const count = again.startStocktake([again.inventoryById.get(TEE)!], AT, 'Selected SKUs', false, 'Ana')
  assert.equal(take(again, count).kind, undefined)
})

test('one permission covers counts and adjustments, and a Stock Counter does not have it', () => {
  load()
  const rbac = useRbacStore()
  const counter = rbac.roles.find((role) => role.id === 'role-mcc-stock-counter')!
  assert.deepEqual([counter.permissionIds.includes('commerce.inventory.edit'), counter.permissionIds.includes('commerce.inventory.manage')], [true, false])
})

test('a count that finds it all there holds a request that was waiting for the same item', () => {
  const store = load()
  const before = stock(store, CAP)
  const id = ask(store, 2, CAP, 'Lost or stolen')
  assert.equal(store.postStocktake(countOne(store, 0), 'Ana'), true)
  assert.equal(ready(store, id), false)
  assert.equal(store.postStocktake(id, 'Ana'), false)
  assert.equal(stock(store, CAP), before)
})
