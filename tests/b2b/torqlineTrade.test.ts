// The Torqline Auto Parts (demo) store's trade accounts as its blueprint seeds them:
// the settings, the five applications and the Wholesale price list, at home and in a
// store that takes Torqline as its theme.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applicationErrors, applyProblem, isApplicationList, rejectionForApplicant, tradeBuyer } from '../../src/b2b/applications.ts'
import { quickOrderRows } from '../../src/b2b/ordering.ts'
import { retailPriceOf, tradeDiscountFor, withTradePrices } from '../../src/b2b/pricing.ts'
import { WHOLESALE_GROUP, isTradeSettings } from '../../src/b2b/settings.ts'
import { checkoutProfile } from '../../src/storefront/checkoutProfile.ts'
import { historyFor, snapshotFor } from '../../src/storefront/demoStores/install.ts'
import { TORQLINE_BLUEPRINT } from '../../src/storefront/demoStores/torqline.ts'
import {
  TORQLINE_CHANNEL_ID, TORQLINE_TRADE_BUYER_EMAIL, TORQLINE_TRADE_DISCOUNT_PCT, TORQLINE_TRADE_PENDING_ID, TORQLINE_TRADE_SETTINGS,
  torqlineTradeApplications,
} from '../../src/storefront/torqlineDemo.ts'
import type { SalesChannel } from '../../src/stores/useSalesChannels.ts'

const TODAY = '2026-12-09'
const home = TORQLINE_BLUEPRINT.homeChannel
const snapshot = snapshotFor(home, 'torqline', TODAY)
const apps = torqlineTradeApplications(TODAY)

test('Torqline takes trade accounts: every shopper sees prices, Wholesale by default, a $300 minimum, bank transfer, and 30 days before applying again', () => {
  const settings = snapshot.trade!.settings
  assert.deepEqual(settings, TORQLINE_TRADE_SETTINGS)
  assert.ok(isTradeSettings(settings))
  assert.equal(settings.enabled, true)
  assert.equal(settings.access, 'everyone')
  assert.equal(settings.defaultGroup, WHOLESALE_GROUP)
  assert.equal(settings.terms.version, '2026-12')
  assert.ok(settings.terms.text.length > 40 && settings.terms.text.length < 600, 'short, plain terms')
  assert.match(settings.terms.text, /\$300/)
  assert.equal(settings.minOrder, 300)
  assert.equal(settings.bankTransfer, true)
  assert.deepEqual(settings.reapply, { when: 'after-days', days: 30 })
})

test('its five applications: a repair shop and a fleet waiting, a mobile mechanic asked a question, a tire and brake shop approved, a reseller rejected without sharing why', () => {
  assert.deepEqual(historyFor(TORQLINE_CHANNEL_ID, TODAY)!.tradeApplications, apps)
  assert.ok(isApplicationList(JSON.parse(JSON.stringify(apps))))
  assert.deepEqual(apps.map((app) => [app.id, app.status, app.business.industry]), [
    ['ta-4001', 'Pending', 'Independent repair shop'],
    ['ta-4002', 'Pending', 'Fleet operator'],
    ['ta-4003', 'Info requested', 'Mobile mechanic'],
    ['ta-4004', 'Approved', 'Tire and brake shop'],
    ['ta-4005', 'Rejected', 'Online reseller'],
  ])
  for (const app of apps) {
    assert.equal(app.channelId, TORQLINE_CHANNEL_ID)
    assert.match(app.applicant.email, /^[a-z.]+@example\.com$/)
    assert.equal(app.termsVersion, '2026-12')
    assert.equal(app.termsAcceptedAt, app.submittedAt)
    assert.ok(app.submittedAt < `${TODAY}T00:00:00Z`, 'sent before today')
    // What it sent would pass the store's form today.
    assert.deepEqual(applicationErrors({ ...app, termsAccepted: true }, TORQLINE_TRADE_SETTINGS), {}, app.id)
  }
  assert.equal(new Set(apps.map((app) => app.applicant.email)).size, 5)
  // The one a walkthrough of the admin opens is still waiting.
  assert.equal(apps.find((app) => app.id === TORQLINE_TRADE_PENDING_ID)?.status, 'Pending')

  const [, , waiting, approved, rejected] = apps
  assert.equal(waiting!.infoRequests.length, 1)
  assert.match(waiting!.infoRequests[0]!.question, /\?/)
  assert.equal(waiting!.infoRequests[0]!.reply, undefined)
  assert.equal(approved!.customerGroup, WHOLESALE_GROUP)
  assert.ok(approved!.decision && approved!.decision.at > approved!.submittedAt)
  assert.equal(rejected!.rejection?.shared, false)
  assert.equal(rejectionForApplicant(rejected!)!.reason, null)
  // Rejected 12 days ago, so it cannot apply again for another 18.
  assert.match(applyProblem(apps, TORQLINE_TRADE_SETTINGS, TORQLINE_CHANNEL_ID, rejected!.applicant.email, TODAY) ?? '', /^You can apply again from /)
})

test('the approved buyer is a tire and brake shop, not the shopper the checkout is filled in with', () => {
  const buyer = tradeBuyer(apps, TORQLINE_CHANNEL_ID, TORQLINE_TRADE_BUYER_EMAIL)
  assert.equal(buyer?.id, 'ta-4004')
  assert.notEqual(TORQLINE_TRADE_BUYER_EMAIL, snapshot.checkout.shopper.email)
  assert.notEqual(TORQLINE_TRADE_BUYER_EMAIL, checkoutProfile('USD').shopper.email)
  assert.equal(tradeBuyer(apps, TORQLINE_CHANNEL_ID, snapshot.checkout.shopper.email), undefined)
  assert.deepEqual(apps.filter((app) => tradeBuyer(apps, TORQLINE_CHANNEL_ID, app.applicant.email)).map((app) => app.id), ['ta-4004'])
})

test('one active price list gives the Wholesale group 25% off on the Torqline store', () => {
  const lists = snapshot.trade!.priceLists
  assert.equal(lists.length, 1)
  const [list] = lists
  assert.deepEqual([list!.status, list!.adjustment, list!.percentage, list!.audienceAttribute, list!.audienceOperator, list!.audienceValue],
    ['Active', 'Decrease', 25, 'Customer Group', 'Equal', WHOLESALE_GROUP])
  assert.deepEqual([list!.salesChannel, list!.channelId], [home.name, home.id])
  assert.equal(list!.productCount, snapshot.products.length)
  assert.equal(TORQLINE_TRADE_DISCOUNT_PCT, 25)
  assert.equal(tradeDiscountFor(lists, home, WHOLESALE_GROUP, TODAY), 25)
  assert.equal(tradeDiscountFor(lists, home, 'VIP', TODAY), 0)
  // Every part is cheaper to the trade, and keeps the price everyone else pays.
  for (const product of snapshot.products) {
    const trade = withTradePrices(product, 25, snapshot.market.currency)
    assert.ok(Number(trade.price) < Number(product.price), product.name)
    assert.equal(retailPriceOf(trade), product.price, product.name)
  }
})

test('Quick order lists every part number the store sells', () => {
  const rows = quickOrderRows(snapshot.products.map((p) => ({ ...p, status: 'Active' as const })))
  assert.ok(rows.length >= snapshot.products.length)
  for (const row of rows) assert.match(row.sku, /^TQ-[A-Z]{3}-\d{4}$/, row.name)
  assert.equal(new Set(rows.map((row) => row.sku)).size, rows.length, 'no part number twice')
})

test('a store that takes Torqline as its theme gets the settings and a price list of its own, and none of the applications', () => {
  const garage: SalesChannel = { ...home, id: 'test-garage', name: 'Test Garage', webStore: { ...home.webStore!, domain: 'test-garage.example', blueprint: { original: 'torqline', slot: 10 } } }
  const copy = snapshotFor(garage, 'torqline', TODAY)
  assert.deepEqual(copy.trade!.settings, TORQLINE_TRADE_SETTINGS)
  const [list] = copy.trade!.priceLists
  assert.deepEqual([list!.salesChannel, list!.channelId], ['Test Garage', 'test-garage'])
  assert.notEqual(list!.id, snapshot.trade!.priceLists[0]!.id)
  assert.equal(tradeDiscountFor(copy.trade!.priceLists, garage, WHOLESALE_GROUP, TODAY), 25)
  assert.equal(tradeDiscountFor(copy.trade!.priceLists, home, WHOLESALE_GROUP, TODAY), 0, 'the copy\'s list is not the home store\'s')
  assert.equal(historyFor('test-garage', TODAY), undefined)
})
