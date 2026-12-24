// The registers' book as the app's stores run it: a sale rung up here, and what was done to a sample
// sale, are kept per account and agree with the stock they moved; receipt numbers are never used
// twice; a sale's own totals are what every screen reads; and today holds no sale still to come.
// The stores import each other with '@/', so the resolve hook is registered first.
import { mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

function memoryStorage(memory: Map<string, string>) {
  return {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, String(value)) },
    removeItem: (key: string) => { memory.delete(key) },
    key: (index: number) => [...memory.keys()][index] ?? null,
    get length() { return memory.size },
    clear: () => memory.clear(),
  }
}

const memory = new Map<string, string>()
const localStorage = memoryStorage(memory)
/** The browser: a new one per test, so the tabs of the last test are let go. */
let window: EventTarget
function openBrowser() {
  memory.clear()
  window = Object.assign(new EventTarget(), { localStorage, setInterval: () => 0 })
  setMaxListeners(0, window)
  Object.assign(globalThis, { localStorage, sessionStorage: memoryStorage(new Map()), window })
}
openBrowser()

const { createPinia, setActivePinia } = await import('pinia')
const { nextTick } = await import('vue')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useContactsStore } = await import('@/stores/useContacts')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { useRetailStore } = await import('@/stores/useRetail')
const { useProfitStore } = await import('@/stores/useProfit')
const { useRegisterStore } = await import('@/stores/useRegister')
const { orderTotal, totalRows, taxIn } = await import('@/commerce/registerSales')
const { POS_PROMOTIONS, lineShares, saleTotals, taxRuleFor } = await import('@/views/Retail/pos/saleModel')

type Commerce = ReturnType<typeof useCommerceStore>
const BOOK = 'mp.commerce.register.v1'
const TOTE = 'pos-BAG-LTH-BLK'

function openTab(): Commerce {
  setActivePinia(createPinia())
  return useCommerceStore()
}

const sellTotes = (commerce: Commerce, qty = 1) => commerce.addPosOrder({
  locationId: 'loc-bondi', registerId: 'reg-bondi-1', staffId: 'assoc-1', total: 249 * qty, tender: 'card', itemCount: qty,
  lines: [{ sku: 'BAG-LTH-BLK', name: 'Leather tote — Black', qty, price: 249 }],
})
const totes = (commerce: Commerce) => commerce.inventoryById.get(TOTE)!.stockByLocation['loc-bondi']
const numbers = (commerce: Commerce) => commerce.posOrders.map((o) => o.orderNumber)

test('a sale is still there after a reload, with the stock it took, and a void then puts it back', async () => {
  openBrowser()
  const first = openTab()
  const samples = first.posOrders.length
  const had = totes(first)!
  const sale = sellTotes(first)
  assert.equal(sale.orderNumber, 'POS-12049', 'the number after the newest sample sale')
  await nextTick()

  const again = openTab()
  assert.equal(again.posOrders.length, samples + 1)
  assert.equal(again.posOrders[0]!.orderNumber, 'POS-12049')
  assert.equal(totes(again), had - 1)
  again.voidPosOrder(sale.id)
  assert.equal(totes(again), had, 'the unit goes back after a reload too')
  await nextTick()

  const third = openTab()
  assert.equal(third.getOrderById(sale.id)!.paymentStatus, 'Voided')
  third.voidPosOrder(sale.id)
  assert.equal(totes(third), had, 'and only once')
  const next = sellTotes(third)
  assert.equal(next.orderNumber, 'POS-12050')
  assert.equal(new Set(numbers(third)).size, third.posOrders.length)
})

test('only what was done here is kept: a sample sale refunded here stays refunded, the sample sales are not stored', async () => {
  openBrowser()
  const commerce = openTab()
  // Paid one way: the refund of a split sale also says where the money goes. Today's sales come in through the day.
  const [full, part] = commerce.posOrders.filter((o) => o.paymentStatus === 'Paid' && parseFloat(o.total) > 50 && (o.tenders?.length ?? 0) < 2)
  commerce.refundPosOrder(full!.id)
  commerce.refundOrder(part!.id, '10.00', 'Damaged')
  commerce.addOrderNote(part!.id, 'Kept the box')
  await nextTick()
  assert.ok(memory.get(BOOK)!.length < 5000, `${memory.get(BOOK)!.length} characters`)

  const again = openTab()
  assert.deepEqual([again.getOrderById(full!.id)!.status, again.getOrderById(full!.id)!.total], ['Refunded', full!.total])
  const kept = again.getOrderById(part!.id)!
  assert.deepEqual([kept.paymentStatus, kept.refunded], ['Partially Refunded', '10.00'])
  assert.deepEqual(kept.timeline.slice(-2).map((e) => e.text.replace(/^Refund of \S+/, 'Refund of X')), ['Refund of X issued — Damaged', 'Kept the box'])
})

test('a browser holding the stock movements of sales it lost goes on from their numbers', async () => {
  openBrowser()
  memory.set('mp.commerce.inventory.v1', JSON.stringify({ balances: { [TOTE]: { 'loc-bondi': 1 } }, counts: [], history: [
    { at: '2026-12-01T10:00:00.000Z', actor: 'assoc-1', location: 'loc-bondi', before: 2, after: 1, sku: 'BAG-LTH-BLK', name: 'Leather tote — Black', reason: 'Register sale', reference: 'POS-21388' },
  ] }))
  const commerce = openTab()
  assert.equal(totes(commerce), 1)
  assert.equal(sellTotes(commerce).orderNumber, 'POS-21389')
})

test('unreadable or half-written saved sales are left out, and the register still works', () => {
  for (const bad of ['{', '[]', '{"2000290":{"sales":[{"order":{"id":200000}}],"changes":{}}}', '{"2000290":null}']) {
    openBrowser()
    memory.set(BOOK, bad)
    const commerce = openTab()
    assert.equal(commerce.posOrders.some((o) => o.id >= 200_000), false)
    assert.equal(sellTotes(commerce).orderNumber, 'POS-12049')
  }
})

test('each account has its own sales, and no number is used in both', async () => {
  openBrowser()
  const commerce = openTab()
  const accounts = useAccountsStore()
  const [here, other] = [accounts.activeId, accounts.accounts.find((a) => a.id !== accounts.activeId)!.id]
  const samples = commerce.posOrders.length
  const sale = sellTotes(commerce)
  const sample = commerce.posOrders.find((o) => o.id < 200_000 && o.paymentStatus === 'Paid')!.id
  commerce.refundPosOrder(sample)
  accounts.switchTo(other)
  await nextTick()
  assert.equal(commerce.getOrderById(sale.id), undefined)
  assert.equal(commerce.getOrderById(sample)!.paymentStatus, 'Paid')
  assert.equal(commerce.posOrders.length, samples)
  assert.equal(sellTotes(commerce).orderNumber, 'POS-12050')
  accounts.switchTo(here)
  await nextTick()
  assert.equal(commerce.posOrders[0]!.orderNumber, 'POS-12049')
  assert.equal(commerce.getOrderById(sample)!.paymentStatus, 'Refunded')
})

test('a sale in another tab shows here', async () => {
  openBrowser()
  const one = openTab()
  const two = openTab()
  sellTotes(one)
  await nextTick()
  window.dispatchEvent(Object.assign(new Event('storage'), { key: BOOK }))
  assert.equal(two.posOrders[0]!.orderNumber, 'POS-12049')
})

/** The sale of the finding: a tote, two tees and a jacket with every kind of discount. */
function discounted(commerce: Commerce, location: { id: string; country: 'AU' | 'NZ' | 'CA' | 'US'; region?: string }) {
  const lines = [
    { sku: 'BAG-LTH-BLK', name: 'Tote', price: 249, qty: 1 },
    { sku: 'TEE-001-BLK-M', name: 'Tee', price: 39, qty: 2 },
    { sku: 'JACK-220-OLI-M', name: 'Jacket', price: 219, qty: 1, discount: { kind: 'percent' as const, value: 25, reason: 'Damaged' as const } },
  ]
  const options = {
    promos: POS_PROMOTIONS, taxRule: taxRuleFor(location.country, location.region),
    orderDiscount: { kind: 'percent' as const, value: 10, reason: 'Loyalty' as const },
    coupon: { code: 'BACK15', title: '15% off', kind: 'percent' as const, value: 15 },
  }
  const totals = saleTotals(lines, options)
  const shares = lineShares(lines, options)
  assert.equal(Math.round(shares.reduce((s, n) => s + n, 0) * 100), Math.round((totals.subtotal + totals.discountTotal) * 100), 'the lines add up')
  return commerce.addPosOrder({
    locationId: location.id, registerId: 'reg-bondi-1', registerName: 'Front counter', staffId: 'assoc-1',
    customer: { id: 7, name: 'Henry Adler', email: 'henry.adler@example.com' },
    total: totals.total, tender: 'card', itemCount: 4, totals: { ...totals, rounding: 0 },
    lines: lines.map((l, i) => ({ sku: l.sku, name: l.name, qty: l.qty, price: l.price, discountPct: (1 - shares[i]! / (l.price * l.qty)) * 100 })),
  })
}

test('a discounted sale adds up everywhere, where tax is in the price and where it is added', () => {
  const c = (n: number) => Math.round(n * 100)
  for (const [location, currency, tax] of [
    [{ id: 'loc-bondi', country: 'AU', region: 'NSW' }, 'AUD', 32.54],
    [{ id: 'loc-auckland', country: 'NZ' }, 'NZD', 46.68],
    [{ id: 'loc-robson', country: 'CA', region: 'BC' }, 'CAD', 42.95],
    [{ id: 'loc-soho', country: 'US', region: 'NY' }, 'USD', 35.79],
  ] as const) {
    openBrowser()
    const commerce = openTab()
    const profit = useProfitStore()
    const before = profit.statementFor(0).detail.revenue
    const sale = discounted(commerce, location)
    const rows = totalRows(sale)
    assert.equal(rows.reduce((s, row) => s + c(row.amount), 0), c(orderTotal(sale)), `${location.id}: the rows add up`)
    assert.equal(rows[0]!.amount, 546)
    assert.equal(taxIn(sale.pos!.totals), tax, `${location.id}: tax`)
    assert.ok(rows.filter((row) => /GST|PST|Tax/.test(row.label)).every((row) => row.amount > 0), 'no tax below zero')
    assert.equal(sale.currency, currency)
    assert.equal(sale.customer.email, 'henry.adler@example.com')
    assert.match(sale.timeline[0]!.text, /^Sold in store — [A-Z].*, Front counter$/)
    const lines = sale.lineItems.reduce((s, l) => s + c(l.qty * parseFloat(l.price) * (1 - l.discountPct / 100)), 0)
    assert.equal(lines, 35790, 'the lines come to the goods')
    const after = profit.statementFor(0).detail.revenue
    assert.equal(c(after.tax - before.tax), c(tax), `${location.id}: the Profit report's tax`)
    assert.equal(c(after.net - before.net), c(orderTotal(sale) - tax), `${location.id}: and its net revenue`)
  }
})

test('no sample sale shows a discount as tax below zero', () => {
  openBrowser()
  for (const order of openTab().posOrders) {
    const rows = totalRows(order)
    assert.equal(rows.reduce((s, row) => s + Math.round(row.amount * 100), 0), Math.round(orderTotal(order) * 100), order.orderNumber)
    assert.ok(order.pos!.totals.taxes.every((row) => row.amount >= 0), order.orderNumber)
  }
})

test('today holds no sale still to come, and yesterday is counted up to the same time', () => {
  for (const hour of [0, 5, 11, 15, 23]) {
    openBrowser()
    mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 22, hour, 9) })
    try {
      const commerce = openTab()
      const now = new Date().toISOString()
      assert.deepEqual(commerce.posOrders.filter((o) => o.pos!.rungAt! > now), [])
      const rung = commerce.posOrders.map((o) => o.pos!.rungAt!)
      assert.deepEqual(rung, [...rung].sort().reverse(), 'newest first')
      const until = new Date(2026, 11, 21, hour, 9).toISOString()
      const yesterday = commerce.posOrders.filter((o) => o.date === '2026-12-21' && o.status === 'Completed' && o.pos!.rungAt! <= until)
      assert.equal(useRetailStore().kpis.txnCountYesterday, yesterday.length)
    } finally {
      mock.timers.reset()
    }
  }
})

test('a member keeps the points of a sale, and one who joined at the till is still there', async () => {
  openBrowser()
  openTab()
  const contacts = useContactsStore()
  const henry = contacts.loyaltyContacts.find((c) => c.lastName === 'Adler')!
  contacts.recordLoyaltyPurchase(henry.id, 254)
  const joined = contacts.addLoyaltyContact({ name: 'Nora Quill', email: 'nora@example.com', phone: '', homeLocationId: 'loc-bondi' })
  contacts.updateContact(joined.id, { phone: '+61 412 000 111' })
  await nextTick()
  openTab()
  const again = useContactsStore()
  assert.deepEqual([again.getContactById(henry.id)!.loyalty!.points, again.getContactById(henry.id)!.loyalty!.visits, again.getContactById(henry.id)!.orders], [9184, 23, 23])
  assert.equal(again.getContactById(joined.id)!.phone, '+61 412 000 111')
  const accounts = useAccountsStore()
  accounts.switchTo(accounts.accounts.find((a) => a.id !== accounts.activeId)!.id)
  await nextTick()
  assert.equal(again.getContactById(henry.id)!.loyalty!.points, 8930, 'another account has not seen the sale')
  assert.equal(again.getContactById(joined.id), undefined)
})

test('a split sale keeps each payment under its own way of paying, and a refund says where the money goes', () => {
  openBrowser()
  const commerce = openTab()
  const profit = useProfitStore()
  const fees = () => Object.fromEntries(profit.statementFor(0).detail.paymentFees.map((f) => [f.label, [f.payments, Math.round(f.charged * 100)]]))
  const before = fees()
  const sale = () => commerce.addPosOrder({
    locationId: 'loc-bondi', registerId: 'reg-bondi-1', staffId: 'assoc-1', total: 254, tender: 'split', itemCount: 1,
    tenders: [{ type: 'cash', amount: 100, tendered: 120 }, { type: 'card', amount: 154 }],
    lines: [{ sku: 'BAG-LTH-BLK', name: 'Tote', qty: 1, price: 254 }],
  })
  const full = sale()
  const after = fees()
  assert.deepEqual([after['Cash, gift cards and transfers']![0]! - before['Cash, gift cards and transfers']![0]!, after['Cash, gift cards and transfers']![1]! - before['Cash, gift cards and transfers']![1]!], [1, 10000])
  assert.deepEqual([after['Cards and wallets']![0]! - before['Cards and wallets']![0]!, after['Cards and wallets']![1]! - before['Cards and wallets']![1]!], [1, 15400])
  assert.equal(full.paymentMethod, 'Cash + Card')
  assert.deepEqual(full.timeline.slice(1).map((e) => e.text), ['Payment of A$100.00 taken (Cash)', 'Payment of A$154.00 taken (Card)'])
  commerce.refundPosOrder(full.id)
  assert.match(commerce.getOrderById(full.id)!.timeline.at(-1)!.text, /: A\$154\.00 to the card and A\$100\.00 in cash$/)

  const part = sale()
  commerce.refundOrder(part.id, '150.00', '')
  commerce.refundOrder(part.id, '10.00', 'Late')
  assert.deepEqual(commerce.getOrderById(part.id)!.timeline.slice(-2).map((e) => e.text), [
    'Refund of A$150.00 issued: A$150.00 to the card',
    'Refund of A$10.00 issued: A$4.00 to the card and A$6.00 in cash — Late',
  ])
  // No sale on record is paid by "Split": each part has its own way.
  assert.equal(commerce.posOrders.some((o) => /split/i.test(o.paymentMethod) || o.tenders!.some((t) => t.type === 'split')), false)
  for (const o of commerce.posOrders) assert.equal(Math.round(o.tenders!.reduce((s, t) => s + t.amount, 0) * 100), Math.round(orderTotal(o) * 100), o.orderNumber)
})

test('the open sale and the parked ones survive a reload, take no stock, and belong to the account', async () => {
  openBrowser()
  const commerce = openTab()
  const register = useRegisterStore()
  const had = totes(commerce)
  const tote = { id: 'L1', sku: 'BAG-LTH-BLK', name: 'Leather tote', variant: 'Black', originalPrice: 249, price: 249, qty: 1, note: 'gift wrap', discount: null }
  register.desk.locationId = 'loc-bondi'
  register.desk.open.lines.push(tote)
  register.desk.open.customerId = 54008
  const parked = register.park('Blue jacket ')
  assert.deepEqual([parked.name, parked.locationId, register.desk.open.lines.length], ['Blue jacket', 'loc-bondi', 0])
  register.desk.open.lines.push({ ...tote, id: 'L2', qty: 2 })
  register.desk.open.payments.push({ type: 'cash', amount: 50 })
  await nextTick()

  assert.equal(totes(openTab()), had)
  const again = useRegisterStore()
  assert.deepEqual(again.desk.open.lines.map((l) => [l.name, l.qty]), [['Leather tote', 2]])
  assert.deepEqual(again.desk.open.payments, [{ type: 'cash', amount: 50 }])
  assert.equal(again.takeParked(parked.id)!.sale.lines[0]!.note, 'gift wrap')
  assert.equal(again.takeParked(parked.id), undefined, 'resumed once')

  const accounts = useAccountsStore()
  accounts.switchTo(accounts.accounts.find((a) => a.id !== accounts.activeId)!.id)
  assert.deepEqual([again.desk.open.lines.length, again.desk.parked.length], [0, 0])
})
