// The orders on account a trade store starts with (src/storefront/demoStores/tradeHistory.ts):
// at the price the company pays today, and in the same state for its buyer as for the merchant.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { atSamplePrices, companiesOn } from '../../src/b2b/accounts.ts'
import { companyCredit } from '../../src/b2b/invoices.ts'
import { quickOrderRows } from '../../src/b2b/ordering.ts'
import { tradeDiscountFor, withTradePrices } from '../../src/b2b/pricing.ts'
import { toDecimal } from '../../src/maropay/money.ts'
import { HALLONVIK_BLUEPRINT } from '../../src/storefront/demoStores/hallonvik.ts'
import { historyFor, snapshotFor } from '../../src/storefront/demoStores/install.ts'
import { TORQLINE_BLUEPRINT } from '../../src/storefront/demoStores/torqline.ts'
import { shopperOrderStatus } from '../../src/storefront/orderStatus.ts'

const TODAY = '2026-12-23'

for (const [blueprint, available] of [[TORQLINE_BLUEPRINT, '9268.90'], [HALLONVIK_BLUEPRINT, '2370.00']] as const) {
  const channel = blueprint.homeChannel
  const { tradeApplications, tradeCompanies: records, tradeOrders: orders } = historyFor(channel.id, TODAY)!
  const companies = companiesOn(channel.id, tradeApplications!, records!)

  test(`${blueprint.id}: a sample order is at the price Quick order gives its company, and its invoice is for its total`, () => {
    const store = snapshotFor(channel, blueprint.id, TODAY)
    assert.ok(orders!.length)
    for (const order of orders!) {
      const company = companies.find((c) => c.id === order.companyId)!
      const pct = tradeDiscountFor(store.trade!.priceLists, channel, company.customerGroup, TODAY)
      const rows = quickOrderRows(store.products.map((p) => ({ ...withTradePrices(p, pct), status: 'Active' as const })))
      const [line] = order.lineItems
      assert.equal(line!.price, rows.find((row) => row.sku === line!.sku)!.price, order.orderNumber)
      assert.equal(order.total, (Number(line!.price) * line!.qty).toFixed(2), order.orderNumber)
      const invoice = records!.invoices.find((i) => i.orderId === order.id)!
      assert.equal(toDecimal(invoice.amount), order.total, order.orderNumber)
      assert.ok(Number(order.total) >= store.trade!.settings.minOrder, 'a trade order the store would take')
    }
    const parent = companies.find((c) => !c.parentId)!
    const bills = records!.invoices.filter((i) => i.companyId === parent.id)
    assert.equal(toDecimal(companyCredit(records!.terms[parent.id]!, bills, 'USD').available), available)
  })

  test(`${blueprint.id}: a sample order the merchant has as complete and shipped is delivered for its buyer`, () => {
    for (const order of orders!) {
      assert.deepEqual([order.status, order.fulfillmentStatus, order.lineItems[0]!.status], ['Completed', 'Shipped', 'Shipped'], order.orderNumber)
      const invoice = records!.invoices.find((i) => i.orderId === order.id)
      assert.equal(shopperOrderStatus(order, invoice).label, 'Delivered', order.orderNumber)
    }
  })
}

test('invoices a browser kept at the earlier sample prices follow the orders; everything else kept stays', () => {
  const seeded = historyFor('torqline-demo', TODAY)!.tradeCompanies!
  const kept = structuredClone(seeded)
  kept.invoices[1]!.amount = { amount: 96000, currency: 'USD' }
  kept.invoices[1]!.receipt = { date: TODAY, method: 'Cheque' }
  const own = { ...kept.invoices[2]!, orderId: 20001, number: 'INV-1004', amount: { amount: 48740, currency: 'USD' } }
  kept.invoices.push(own)
  const read = atSamplePrices(kept, seeded)
  assert.deepEqual(read.invoices[1], { ...kept.invoices[1], amount: seeded.invoices[1]!.amount })
  assert.deepEqual(read.invoices.at(-1), own)
  assert.deepEqual({ ...read, invoices: [] }, { ...kept, invoices: [] })
})
