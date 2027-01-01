// Refunds as the app keeps them, and the Refunds report over the demo's orders (src/stores/useRefunds.ts):
// a refund keeps its reason and who gave it, wherever it was given, and is there after a reload.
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
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useRefundsStore } = await import('@/stores/useRefunds')
const { useRbacStore } = await import('@/stores/useRbac')
const { useMaropayStore } = await import('@/stores/useMaropay')
const { amountRefunded } = await import('@/commerce/orderRules')
const { localDateKey } = await import('@/utils/localDate')

const settle = () => new Promise((resolve) => setTimeout(resolve, 10))
const ALL = { preset: 'This year' } as const
const cents = (amount: number) => Math.round(amount * 100)

/** The app as a tab starts it: its own stores over the same browser storage. */
function openTab() {
  setActivePinia(createPinia())
  return { commerce: useCommerceStore(), refunds: useRefundsStore() }
}
type Tab = ReturnType<typeof openTab>
const rowsFor = (tab: Tab, orderId: number) => tab.refunds.refunds.filter((row) => row.orderId === orderId)
const paidSale = (tab: Tab) => tab.commerce.posOrders.find((o) => o.paymentStatus === 'Paid' && o.lineItems.length === 2 && o.lineItems.every((l) => l.qty === 1))!

test('every sample refund says why and who, and an order’s refunds come to what it gave back', () => {
  memory.clear()
  const { commerce, refunds } = openTab()
  const given = new Map<number, number>()
  for (const row of refunds.refunds) given.set(row.orderId, (given.get(row.orderId) ?? 0) + cents(row.amount))
  const refunded = commerce.orders.filter((o) => amountRefunded(o) > 0)
  assert.ok(refunded.length > 500)
  assert.equal(given.size, refunded.length)
  for (const order of refunded) assert.equal(given.get(order.id), cents(amountRefunded(order)), order.orderNumber)
  assert.deepEqual(refunds.refunds.filter((row) => !row.reason || !row.by).map((row) => row.orderNumber), [])
  assert.deepEqual([...new Set(refunds.refunds.map((row) => row.by!))].filter((by) => by.startsWith('assoc-')), [], 'staff go by their names')
})

test('an order refunded before it was sent is not refunded for the state of its items, and its timeline writes the amount as everywhere', () => {
  memory.clear()
  const { commerce } = openTab()
  const unsent = commerce.orders.filter((o) => !o.pos && o.paymentStatus === 'Refunded' && !['Shipped', 'Return Requested'].includes(o.fulfillmentStatus))
  assert.ok(unsent.length > 3)
  for (const order of unsent) assert.equal(order.refunds![0]!.reason, 'Changed mind', order.orderNumber)
  const large = unsent.find((o) => Number(o.total) === 1040)!
  assert.match(large.timeline.at(-1)!.text, /^Refund of \$1,040\.00 issued/)
})

test('two refunds of one order on the same day are listed newest first, as the rest are', () => {
  memory.clear()
  const tab = openTab()
  const web = tab.commerce.orders.find((o) => !o.pos && !o.paymentId && o.paymentStatus === 'Paid' && Number(o.total) > 20)!
  assert.ok(tab.commerce.refundOrder(web.id, '5.00', 'Other').ok)
  assert.ok(tab.commerce.refundOrder(web.id, '8.00', 'Other').ok)
  assert.deepEqual(rowsFor(tab, web.id).map((row) => row.amount), [8, 5])
})

test('the report’s splits come to its total, for everywhere and for one store', () => {
  memory.clear()
  const { refunds } = openTab()
  for (const place of [null, 'Bondi Junction', 'Online Store']) {
    const report = refunds.report({ preset: 'Last 90 days' }, place)
    const total = cents(report.totals.amount)
    assert.ok(total > 0, String(place))
    for (const split of [report.rows, report.reasons, report.givers]) assert.equal(split.reduce((sum, row) => sum + cents(row.amount), 0), total)
    assert.equal(report.items.reduce((sum, row) => sum + cents(row.amount), 0) + cents(report.totals.withoutItem), total)
    assert.ok(report.totals.share! > 0 && report.totals.share! < 0.2, `${place}: ${report.totals.share}`)
    assert.ok(report.prior)
  }
  assert.equal(refunds.report({ preset: 'This year' }, null).prior, null)
})

test('a refund at the register keeps its reason, who gave it and where the item went, after a reload too', async () => {
  memory.clear()
  const first = openTab()
  const { id, lineItems } = paidSale(first)
  const back = Number(lineItems[0]!.price)
  assert.ok(first.commerce.refundPosOrder(id, { amount: back, units: [1, 0], staffId: 'assoc-3', staffName: 'Priya Sharma', reason: 'Faulty or damaged' }).ok)
  const check = (tab: Tab) => {
    const [row, ...more] = rowsFor(tab, id)
    assert.equal(more.length, 0)
    assert.deepEqual([row!.by, row!.reason, row!.amount, row!.restocked, row!.items.map((item) => item.sku)], ['Priya Sharma', 'Faulty or damaged', back, false, [lineItems[0]!.sku]])
  }
  check(first)
  assert.match(first.commerce.getOrderById(id)!.timeline.at(-1)!.text, /issued at the register by Priya Sharma — Faulty or damaged\. Brought back: .*, not put back in stock$/)
  await settle()
  check(openTab())
})

test('a change to a sample sale keeps the refunds given here, not the one it came with', async () => {
  memory.clear()
  const first = openTab()
  const sale = first.commerce.posOrders.find((o) => o.paymentStatus === 'Partially Refunded')!
  const seeded = rowsFor(first, sale.id)[0]!
  first.commerce.setOrderTags(sale.id, ['VIP'])
  first.commerce.refundPosOrder(sale.id, { amount: 1, staffId: 'assoc-1', reason: 'Other', locationId: 'loc-soho' })
  await settle()
  const [book] = Object.values(JSON.parse(memory.get('mp.commerce.register.v1')!)) as [{ changes: Record<string, { refunds: { amount: string }[] }> }]
  assert.deepEqual(book.changes[sale.id]!.refunds.map((refund) => refund.amount), ['1.00'])
  assert.deepEqual(rowsFor(openTab(), sale.id).map((row) => [row.amount, row.reason, row.place]), [[1, 'Other', 'SoHo Flagship'], [seeded.amount, seeded.reason, seeded.place]], 'newest first')
})

test('Maropay: a refund on its way counts with its reason, and a sample order keeps what it knows of its own', () => {
  memory.clear()
  const tab = openTab()
  const known = new Map(tab.refunds.refunds.map((row) => [row.id, row]))
  const maropay = useMaropayStore()
  maropay.applyScenario('m05')
  const tracked = tab.commerce.orders.filter((o) => o.paymentId)
  const seeded = tracked.flatMap((o) => rowsFor(tab, o.id)).filter((row) => known.has(row.id))
  assert.ok(seeded.length > 0)
  for (const row of seeded) assert.deepEqual(row, known.get(row.id), row.orderNumber)

  const paid = tracked.find((o) => o.paymentStatus === 'Paid')!
  maropay.setFailure('refundOutcome', 'pending')
  assert.ok(tab.commerce.refundOrder(paid.id, '20.00', 'Faulty or damaged').ok)
  const today = localDateKey(new Date())
  assert.deepEqual(rowsFor(tab, paid.id).map((row) => [row.day, row.amount, row.reason, row.by]), [[today, 20, 'Faulty or damaged', useRbacStore().currentUser!.name]])
})

test('a refund kept before reasons were is still counted, with no reason made up', async () => {
  memory.clear()
  const first = openTab()
  const { id } = paidSale(first)
  first.commerce.refundPosOrder(id, { amount: 10, staffId: 'assoc-1', reason: 'Other' })
  await settle()
  const key = 'mp.commerce.register.v1'
  const books = JSON.parse(memory.get(key)!)
  for (const book of Object.values(books) as { changes: Record<string, { refunds?: unknown }> }[]) for (const change of Object.values(book.changes)) delete change.refunds
  memory.set(key, JSON.stringify(books))
  const [row] = rowsFor(openTab(), id)
  assert.deepEqual([row!.amount, row!.reason, row!.by], [10, null, null])
})

test('a refund from an order’s page is by whoever is signed in', () => {
  memory.clear()
  const tab = openTab()
  const web = tab.commerce.orders.find((o) => !o.pos && !o.paymentId && o.paymentStatus === 'Paid')!
  assert.ok(tab.commerce.refundOrder(web.id, '5.00', 'Late delivery').ok)
  const me = useRbacStore().currentUser!.name
  assert.deepEqual(rowsFor(tab, web.id).map((row) => [row.amount, row.reason, row.by, row.items.length]), [[5, 'Late delivery', me, 0]])
  const sale = paidSale(tab)
  assert.ok(tab.commerce.refundOrder(sale.id, '5.00', 'Other').ok)
  assert.equal(rowsFor(tab, sale.id)[0]!.by, me)
})

test('an account keeps its own reasons, and the ones it had stay on refunds already given', async () => {
  memory.clear()
  const first = openTab()
  assert.ok(first.refunds.reasons.length > 3)
  const before = cents(first.refunds.report(ALL, null).totals.amount)
  // The sample orders follow today's date, so which reasons were given does too.
  const given = first.refunds.report(ALL, null).reasons.map((row) => row.reason)
  first.refunds.saveReasons([{ label: ' Broken zip ', restock: false }])
  assert.deepEqual(first.refunds.reasons, [{ label: 'Broken zip', restock: false }])
  await settle()
  const again = openTab()
  assert.deepEqual(again.refunds.reasons, [{ label: 'Broken zip', restock: false }])
  assert.equal(cents(again.refunds.report(ALL, null).totals.amount), before)
  assert.ok(given.length && !given.includes('Broken zip'))
  assert.deepEqual(again.refunds.report(ALL, null).reasons.map((row) => row.reason), given)
})
