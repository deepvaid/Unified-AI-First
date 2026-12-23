// Refunds, voids and the kept Retail settings as the app's stores run them: a refund at the till gives
// back what was asked, puts the items back where they were brought to, and takes the points with it; the
// order page's refund of the same sale agrees; settings and a deactivated register survive a reload; a
// resync ends; an offline sale waits until the register is back.
import { mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
  key: (index: number) => [...memory.keys()][index] ?? null,
  get length() { return memory.size },
  clear: () => memory.clear(),
}
function openBrowser() {
  memory.clear()
  const window = Object.assign(new EventTarget(), { localStorage, setInterval: () => 0 })
  setMaxListeners(0, window)
  Object.assign(globalThis, { localStorage, sessionStorage: localStorage, window })
}
openBrowser()

const { createPinia, setActivePinia } = await import('pinia')
const { nextTick } = await import('vue')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useContactsStore } = await import('@/stores/useContacts')
const { useRetailStore } = await import('@/stores/useRetail')
const { useProfitStore } = await import('@/stores/useProfit')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { amountRefunded, leftToRefund } = await import('@/commerce/orderRules')

type Commerce = ReturnType<typeof useCommerceStore>
function openTab(): Commerce {
  setActivePinia(createPinia())
  return useCommerceStore()
}
const held = (commerce: Commerce, sku: string, at = 'loc-bondi') => commerce.inventoryById.get('pos-' + sku)!.stockByLocation[at]!
const henry = () => useContactsStore().loyaltyContacts.find((c) => c.lastName === 'Adler')!

/** The sale of the finding: two totes and a cap to Henry, 20% off, $426.40. */
function sellToHenry(commerce: Commerce) {
  const { id, email } = henry()
  const order = commerce.addPosOrder({
    locationId: 'loc-bondi', registerId: 'reg-bondi-1', staffId: 'assoc-1', total: 426.4, tender: 'card', itemCount: 3,
    customer: { id, name: 'Henry Adler', email },
    lines: [
      { sku: 'BAG-LTH-BLK', name: 'Leather tote — Black', qty: 2, price: 249, discountPct: 20 },
      { sku: 'CAP-001-NVY', name: 'Cap — Navy', qty: 1, price: 35, discountPct: 20 },
    ],
  })
  useContactsStore().recordLoyaltyPurchase(id, 426.4)
  return order
}

test('an item brought back goes into stock and takes its points; the rest later adds up to the sale', async () => {
  openBrowser()
  const commerce = openTab()
  const start = { totes: held(commerce, 'BAG-LTH-BLK'), caps: held(commerce, 'CAP-001-NVY'), points: henry().loyalty!.points, spend: henry().revenue, tier: henry().loyalty!.tier }
  const sale = sellToHenry(commerce)
  assert.deepEqual(commerce.refundPosOrder(sale.id, { amount: 199.2, units: [1, 0], restockAt: 'loc-bondi', staffId: 'assoc-1' }), { ok: true })
  assert.deepEqual([sale.status, sale.paymentStatus, sale.refunded, sale.total], ['Completed', 'Partially Refunded', '199.20', '426.40'])
  assert.equal(held(commerce, 'BAG-LTH-BLK'), start.totes - 1)
  assert.equal(commerce.stockHistory[0]!.reason, 'Register return')
  assert.equal(commerce.stockHistory[0]!.reference, sale.orderNumber)
  assert.equal(henry().loyalty!.points, start.points + 227)
  await nextTick()

  const again = openTab()
  const kept = again.getOrderById(sale.id)!
  assert.deepEqual(kept.lineItems.map((l) => l.returned ?? 0), [1, 0])
  again.refundPosOrder(sale.id, { units: [5, 1], restockAt: 'loc-bondi', staffId: 'assoc-1' })
  assert.deepEqual([kept.status, kept.paymentStatus, kept.total], ['Refunded', 'Refunded', '-426.40'])
  assert.deepEqual([held(again, 'BAG-LTH-BLK'), held(again, 'CAP-001-NVY')], [start.totes, start.caps], 'never more than was sold')
  assert.deepEqual([henry().loyalty!.points, henry().revenue, henry().loyalty!.tier], [start.points, start.spend, start.tier])
  assert.equal(again.refundPosOrder(sale.id, { amount: 1 }).ok, false)
  assert.equal(henry().loyalty!.points, start.points)
})

test('goods that are not put back leave the stock alone, and one brought to another store goes in there', () => {
  openBrowser()
  const commerce = openTab()
  const sale = sellToHenry(commerce)
  const [bondi, soho] = [held(commerce, 'CAP-001-NVY'), held(commerce, 'CAP-001-NVY', 'loc-soho')]
  commerce.refundPosOrder(sale.id, { amount: 28, units: [0, 1] })
  assert.deepEqual([held(commerce, 'CAP-001-NVY'), sale.lineItems[1]!.returned], [bondi, 1])
  const other = sellToHenry(commerce)
  commerce.refundPosOrder(other.id, { amount: 28, units: [0, 1], restockAt: 'loc-soho', staffId: 'assoc-7' })
  assert.deepEqual([held(commerce, 'CAP-001-NVY'), held(commerce, 'CAP-001-NVY', 'loc-soho')], [bondi - 1, soho + 1])
})

test('the order page and the till leave the same sale the same way, whichever refunds first', () => {
  openBrowser()
  const commerce = openTab()
  const start = henry().loyalty!.points
  const [till, page] = [sellToHenry(commerce), sellToHenry(commerce)]
  commerce.refundPosOrder(till.id, { amount: 100 })
  commerce.refundOrder(page.id, '326.40', 'Late')
  assert.equal(leftToRefund(till), 326.4)
  commerce.refundOrder(till.id, '326.40', '')
  commerce.refundPosOrder(page.id, { amount: 100 })
  for (const order of [till, page]) assert.deepEqual([order.status, order.paymentStatus, order.total, amountRefunded(order)], ['Refunded', 'Refunded', '-426.40', 426.4])
  assert.equal(henry().loyalty!.points, start)
  assert.equal(commerce.refundOrder(page.id, '1.00', '').ok, false)
})

test('a void takes the points back too, and a partly refunded sale is not voided', () => {
  openBrowser()
  const commerce = openTab()
  const start = henry().loyalty!.points
  const sale = sellToHenry(commerce)
  commerce.voidPosOrder(sale.id)
  assert.equal(henry().loyalty!.points, start)
  const part = sellToHenry(commerce)
  commerce.refundPosOrder(part.id, { amount: 10 })
  const totes = held(commerce, 'BAG-LTH-BLK')
  commerce.voidPosOrder(part.id)
  assert.deepEqual([part.paymentStatus, held(commerce, 'BAG-LTH-BLK')], ['Partially Refunded', totes])
})

test('a sample sale partly refunded has the item that came back, and keeps a return made here', async () => {
  openBrowser()
  const commerce = openTab()
  const samples = commerce.posOrders.filter((o) => o.paymentStatus === 'Partially Refunded')
  assert.deepEqual(samples.filter((o) => leftToRefund(o) <= 0 || amountRefunded(o) <= 0).map((o) => o.orderNumber), [], 'part of each was given back, not all')
  const several = samples.find((o) => o.lineItems.length > 1)!
  assert.equal(several.lineItems.at(-1)!.returned, several.lineItems.at(-1)!.qty)
  const paid = commerce.posOrders.find((o) => o.id < 200_000 && o.paymentStatus === 'Paid' && o.lineItems[0]!.qty === 1 && o.lineItems.length > 1)!
  commerce.refundPosOrder(paid.id, { amount: 5, units: [1] })
  await nextTick()
  const again = openTab().getOrderById(paid.id)!
  assert.deepEqual([again.lineItems[0]!.returned, again.lineItems[1]!.returned ?? 0, again.refunded], [1, 0, '5.00'])
})

test('a surcharge is part of the sale, a tip is beside it, and Profit counts the first only', () => {
  openBrowser()
  const commerce = openTab()
  const profit = useProfitStore()
  const before = profit.statementFor(0).detail.revenue
  const sale = commerce.addPosOrder({
    locationId: 'loc-bondi', registerId: 'reg-bondi-1', staffId: 'assoc-1', total: 111.1, tender: 'card', itemCount: 1,
    lines: [{ sku: 'CAP-001-NVY', name: 'Cap', qty: 1, price: 110 }],
    totals: { subtotal: 110, discounts: [], discountTotal: 0, taxMode: 'inclusive', taxes: [{ label: 'GST', rate: 0.1, amount: 10.1 }], total: 110, rounding: 0, surcharge: 1.1, surchargePct: 1, tip: 11 },
    tenders: [{ type: 'card', amount: 111.1, tip: 11 }],
  })
  assert.match(sale.timeline.at(-1)!.text, /^Payment of A\$122\.10 taken \(Card\), A\$11\.00 of it a tip$/)
  const after = profit.statementFor(0).detail.revenue
  assert.equal(Math.round((after.net - before.net) * 100), 10100)
  assert.equal(leftToRefund(sale), 111.1)
})

test('Retail settings are kept per account, and unreadable ones fall back to the defaults', async () => {
  openBrowser()
  openTab()
  const retail = useRetailStore()
  retail.updatePaymentsSettings({ tapToPayEnabled: false, surchargeEnabled: true, tippingEnabled: true, cashRoundingEnabled: false })
  retail.updateTillSettings({ printReceipt: false })
  retail.updateReceiptSettings({ defaultDelivery: 'email' })
  retail.deactivateRegisters(['reg-bondi-1'])
  await nextTick()
  openTab()
  const again = useRetailStore()
  const { tapToPayEnabled, surchargeEnabled, tippingEnabled, cashRoundingEnabled } = again.paymentsSettings
  assert.deepEqual([tapToPayEnabled, surchargeEnabled, tippingEnabled, cashRoundingEnabled], [false, true, true, false])
  assert.deepEqual([again.tillSettings.printReceipt, again.tillSettings.emailReceipt, again.receiptSettings.defaultDelivery], [false, true, 'email'])
  const front = () => again.registerList.find((r) => r.id === 'reg-bondi-1')!
  assert.deepEqual([front().deactivated, front().status], [true, 'offline'])
  again.pairAgain('reg-bondi-1')
  assert.deepEqual([front().deactivated, front().status], [false, 'online'])
  const accounts = useAccountsStore()
  accounts.switchTo(accounts.accounts.find((a) => a.id !== accounts.activeId)!.id)
  await nextTick()
  assert.equal(again.paymentsSettings.tapToPayEnabled, true, 'another account has its own')

  for (const bad of ['{', '[]', '{"2000290":{"payments":{}}}', '{"2000290":null}']) {
    memory.set('mp.retail.settings.v1', bad)
    openTab()
    assert.equal(useRetailStore().paymentsSettings.tapToPayEnabled, true)
  }
})

test('a resync ends, a deactivated register stays off, and an offline sale waits for the connection', () => {
  openBrowser()
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    openTab()
    const retail = useRetailStore()
    const of = (id: string) => retail.registerList.find((r) => r.id === id)!
    retail.deactivateRegisters(['reg-bondi-2'])
    retail.forceResync(['reg-bondi-2', 'reg-bondi-3'])
    assert.deepEqual([of('reg-bondi-2').status, of('reg-bondi-3').status], ['offline', 'syncing'])
    mock.timers.tick(5000)
    assert.deepEqual([of('reg-bondi-3').status, of('reg-bondi-3').pendingOfflineTxns], ['online', 0])
    retail.setOfflineMode(true)
    retail.queueOfflineSale('reg-bondi-1')
    retail.queueOfflineSale('reg-bondi-1')
    assert.equal(of('reg-bondi-1').pendingOfflineTxns, 2)
    retail.forceResync(['reg-bondi-1'])
    mock.timers.tick(5000)
    assert.deepEqual([of('reg-bondi-1').status, of('reg-bondi-1').pendingOfflineTxns], ['offline', 2], 'it cannot sync while it is offline')
    retail.setOfflineMode(false)
    mock.timers.tick(5000)
    assert.deepEqual([of('reg-bondi-1').status, of('reg-bondi-1').pendingOfflineTxns], ['online', 0])
  } finally {
    mock.timers.reset()
  }
})

test('a part refund comes off today\'s sales at its store, as it does on Retail home', async () => {
  openBrowser()
  const commerce = openTab()
  const retail = useRetailStore()
  const bondi = () => retail.locationList.find((l) => l.id === 'loc-bondi')!.todaysSales
  retail.setActiveContext('pos-store', 'loc-bondi')
  const sale = sellToHenry(commerce)
  await nextTick()
  const before = bondi()
  assert.ok(Math.abs(retail.kpis.salesToday - before) < 0.01)
  commerce.refundPosOrder(sale.id, { amount: 100 })
  await nextTick()
  assert.ok(Math.abs(before - bondi() - 100) < 0.01, `${before} to ${bondi()}`)
  assert.ok(Math.abs(retail.kpis.salesToday - bondi()) < 0.01)
})
