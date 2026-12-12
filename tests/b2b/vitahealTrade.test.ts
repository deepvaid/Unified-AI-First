// The Vitaheal (demo) store's trade accounts as its blueprint seeds them: the
// settings, the five applications and the Wholesale price list, at home and in a
// store that takes Vitaheal as its theme.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applicationErrors, applicationNumber, applyProblem, isApplicationList, rejectionForApplicant, tradeBuyer } from '../../src/b2b/applications.ts'
import { retailPriceOf, tradeDiscountFor, withTradePrices } from '../../src/b2b/pricing.ts'
import { WHOLESALE_GROUP, isTradeSettings } from '../../src/b2b/settings.ts'
import { checkoutProfile } from '../../src/storefront/checkoutProfile.ts'
import { DEMO_STORES } from '../../src/storefront/demoStores/index.ts'
import { historyFor, snapshotFor } from '../../src/storefront/demoStores/install.ts'
import { VITAHEAL_BLUEPRINT } from '../../src/storefront/demoStores/vitaheal.ts'
import {
  VITAHEAL_CHANNEL_ID, VITAHEAL_TRADE_BUYER_EMAIL, VITAHEAL_TRADE_DISCOUNT_PCT, VITAHEAL_TRADE_SETTINGS, vitahealTradeApplications,
} from '../../src/storefront/vitahealDemo.ts'
import type { SalesChannel } from '../../src/stores/useSalesChannels.ts'

const TODAY = '2026-12-06'
const home = VITAHEAL_BLUEPRINT.homeChannel
const snapshot = snapshotFor(home, 'vitaheal', TODAY)
const apps = vitahealTradeApplications(TODAY)

test('Vitaheal takes trade accounts: Wholesale by default, terms 2026-12, a $250 minimum, bank transfer, and 30 days before applying again', () => {
  const settings = snapshot.trade!.settings
  assert.deepEqual(settings, VITAHEAL_TRADE_SETTINGS)
  assert.ok(isTradeSettings(settings))
  assert.equal(settings.enabled, true)
  assert.equal(settings.defaultGroup, WHOLESALE_GROUP)
  assert.equal(settings.terms.version, '2026-12')
  assert.ok(settings.terms.text.length > 40 && settings.terms.text.length < 600, 'short, plain terms')
  assert.equal(settings.minOrder, 250)
  assert.equal(settings.bankTransfer, true)
  assert.deepEqual(settings.reapply, { when: 'after-days', days: 30 })
})

test('its six applications: three pending (one from a second clinic of the approved business), one waiting on the applicant, one approved, one rejected without sharing why', () => {
  assert.deepEqual(historyFor(VITAHEAL_CHANNEL_ID, TODAY)!.tradeApplications, apps)
  assert.ok(isApplicationList(JSON.parse(JSON.stringify(apps))))
  assert.deepEqual(apps.map((app) => [app.id, app.status]), [
    ['ta-1001', 'Pending'], ['ta-1002', 'Pending'], ['ta-1006', 'Pending'], ['ta-1003', 'Info requested'], ['ta-1004', 'Approved'], ['ta-1005', 'Rejected'],
  ])
  assert.deepEqual(apps.map((app) => applicationNumber(app)), ['TA-1001', 'TA-1002', 'TA-1006', 'TA-1003', 'TA-1004', 'TA-1005'])
  assert.deepEqual(apps.map((app) => app.business.industry), ['Gym or fitness studio', 'Pharmacy', 'Clinic', 'Health-food shop', 'Clinic', 'Hotel or spa'])
  for (const app of apps) {
    assert.equal(app.channelId, VITAHEAL_CHANNEL_ID)
    assert.match(app.applicant.email, /^[a-z.]+@example\.com$/)
    assert.equal(app.termsVersion, '2026-12')
    assert.equal(app.termsAcceptedAt, app.submittedAt)
    assert.ok(app.submittedAt < `${TODAY}T00:00:00Z`, 'sent before today')
    // What it sent would pass the store's form today.
    assert.deepEqual(applicationErrors({ ...app, termsAccepted: true }, VITAHEAL_TRADE_SETTINGS), {}, app.id)
    // The store insists on a resale certificate, so each sent one.
    assert.deepEqual(app.documents?.map((document) => [document.kind, document.sample]), [['resale-certificate', '/storefront/trade-docs/sample-resale-certificate.pdf']], app.id)
  }
  assert.equal(new Set(apps.map((app) => app.applicant.email)).size, 6)

  const [, , secondClinic, waiting, approved, rejected] = apps
  // The second clinic is the approved business again: the same tax ID, another person.
  assert.equal(secondClinic!.business.taxId, approved!.business.taxId)
  assert.notEqual(secondClinic!.applicant.email, approved!.applicant.email)
  assert.equal(waiting!.infoRequests.length, 1)
  assert.match(waiting!.infoRequests[0]!.question, /\?/)
  assert.equal(waiting!.infoRequests[0]!.reply, undefined)
  assert.equal(approved!.customerGroup, WHOLESALE_GROUP)
  assert.ok(approved!.decision && approved!.decision.at > approved!.submittedAt)
  assert.equal(rejected!.rejection?.shared, false)
  assert.equal(rejectionForApplicant(rejected!)!.reason, null)
  assert.ok(rejectionForApplicant(rejected!)!.message)
  // Rejected 13 days ago, so it cannot apply again for another 17.
  assert.match(applyProblem(apps, VITAHEAL_TRADE_SETTINGS, VITAHEAL_CHANNEL_ID, rejected!.applicant.email, TODAY) ?? '', /^You can apply again from /)
})

test('the approved buyer is not the shopper the checkout is filled in with', () => {
  const buyer = tradeBuyer(apps, VITAHEAL_CHANNEL_ID, VITAHEAL_TRADE_BUYER_EMAIL)
  assert.equal(buyer?.id, 'ta-1004')
  assert.notEqual(VITAHEAL_TRADE_BUYER_EMAIL, snapshot.checkout.shopper.email)
  assert.notEqual(VITAHEAL_TRADE_BUYER_EMAIL, checkoutProfile('USD').shopper.email)
  assert.equal(tradeBuyer(apps, VITAHEAL_CHANNEL_ID, snapshot.checkout.shopper.email), undefined)
  // Every other applicant shops at the usual prices.
  assert.deepEqual(apps.filter((app) => tradeBuyer(apps, VITAHEAL_CHANNEL_ID, app.applicant.email)).map((app) => app.id), ['ta-1004'])
})

test('one active price list gives the Wholesale group 30% off on the Vitaheal store', () => {
  const lists = snapshot.trade!.priceLists
  assert.equal(lists.length, 1)
  const [list] = lists
  assert.deepEqual([list!.status, list!.adjustment, list!.percentage, list!.audienceAttribute, list!.audienceOperator, list!.audienceValue],
    ['Active', 'Decrease', 30, 'Customer Group', 'Equal', WHOLESALE_GROUP])
  assert.deepEqual([list!.salesChannel, list!.channelId], [home.name, home.id])
  assert.equal(list!.productCount, snapshot.products.length)
  assert.equal(VITAHEAL_TRADE_DISCOUNT_PCT, 30)
  assert.equal(tradeDiscountFor(lists, home, WHOLESALE_GROUP, TODAY), 30)
  assert.equal(tradeDiscountFor(lists, home, 'VIP', TODAY), 0)
  // Unwind: the $39.99 bag is $27.99 to the trade.
  const unwind = withTradePrices(snapshot.products.find((p) => p.id === 2001)!, 30, snapshot.market.currency)
  assert.deepEqual([unwind.price, retailPriceOf(unwind)], ['27.99', '39.99'])
})

test('a store that takes Vitaheal as its theme gets the settings and a price list of its own, and none of the applications', () => {
  const garage: SalesChannel = { ...home, id: 'test-garage', name: 'Test Garage', webStore: { ...home.webStore!, domain: 'test-garage.example', blueprint: { original: 'vitaheal', slot: 10 } } }
  const copy = snapshotFor(garage, 'vitaheal', TODAY)
  assert.deepEqual(copy.trade!.settings, VITAHEAL_TRADE_SETTINGS)
  const [list] = copy.trade!.priceLists
  assert.deepEqual([list!.salesChannel, list!.channelId], ['Test Garage', 'test-garage'])
  assert.notEqual(list!.id, snapshot.trade!.priceLists[0]!.id)
  assert.equal(tradeDiscountFor(copy.trade!.priceLists, garage, WHOLESALE_GROUP, TODAY), 30)
  assert.equal(tradeDiscountFor(copy.trade!.priceLists, home, WHOLESALE_GROUP, TODAY), 0, 'the copy\'s list is not the home store\'s')
  assert.equal(historyFor('test-garage', TODAY), undefined)
})

test('no other demo store but the candy wholesaler Hallonvik and the parts store Torqline takes trade accounts', () => {
  for (const blueprint of DEMO_STORES.filter((b) => !['vitaheal', 'hallonvik', 'torqline'].includes(b.id))) {
    assert.equal(snapshotFor(blueprint.homeChannel, blueprint.id, TODAY).trade, undefined, blueprint.id)
    assert.equal(historyFor(blueprint.homeChannel.id, TODAY)?.tradeApplications, undefined, blueprint.id)
  }
})
