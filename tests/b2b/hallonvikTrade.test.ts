// The Hallonvik Candy (demo) store's trade accounts as its blueprint seeds them: a
// trade-only store (prices for approved trade buyers alone), its settings, its five
// applications and no price list (the catalogue prices are the trade prices), at home
// and in a store that takes Hallonvik as its theme.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applicationErrors, applyProblem, isApplicationList, rejectionForApplicant, tradeBuyer } from '../../src/b2b/applications.ts'
import { retailPriceFor, tradeDiscountFor, withTradePrices } from '../../src/b2b/pricing.ts'
import { WHOLESALE_GROUP, isTradeSettings, pricesShownTo } from '../../src/b2b/settings.ts'
import { checkoutProfile } from '../../src/storefront/checkoutProfile.ts'
import { HALLONVIK_BLUEPRINT } from '../../src/storefront/demoStores/hallonvik.ts'
import { historyFor, snapshotFor } from '../../src/storefront/demoStores/install.ts'
import {
  HALLONVIK_CHANNEL_ID, HALLONVIK_TRADE_BUYER_EMAIL, HALLONVIK_TRADE_SETTINGS, hallonvikTradeApplications,
} from '../../src/storefront/hallonvikDemo.ts'
import { pagePrice } from '../../src/storefront/productPage.ts'
import type { SalesChannel } from '../../src/stores/useSalesChannels.ts'

const TODAY = '2026-12-07'
const home = HALLONVIK_BLUEPRINT.homeChannel
const snapshot = snapshotFor(home, 'hallonvik', TODAY)
const apps = hallonvikTradeApplications(TODAY)

test('Hallonvik sells to the trade only: prices for approved buyers, Wholesale by default, a $500 minimum, bank transfer, 30 days before applying again', () => {
  const settings = snapshot.trade!.settings
  assert.deepEqual(settings, HALLONVIK_TRADE_SETTINGS)
  assert.ok(isTradeSettings(settings))
  assert.equal(settings.enabled, true)
  assert.equal(settings.access, 'approved')
  assert.equal(settings.defaultGroup, WHOLESALE_GROUP)
  assert.deepEqual(settings.requiredFields, ['phone', 'taxId'])
  assert.equal(settings.terms.version, '2026-12')
  assert.ok(settings.terms.text.length > 40 && settings.terms.text.length < 800, 'short, plain terms')
  assert.match(settings.terms.text, /\$500/, 'the terms name the minimum order the settings hold')
  assert.equal(settings.minOrder, 500)
  assert.equal(settings.bankTransfer, true)
  assert.deepEqual(settings.reapply, { when: 'after-days', days: 30 })
  // Nobody but a signed-in approved buyer sees a price.
  assert.equal(pricesShownTo(settings, false), false)
  assert.equal(pricesShownTo(settings, true), true)
})

test('its five applications: a grocery chain and a convenience group waiting, a cinema chain asked a question, a pick and mix shop approved, an importer sent to the export team', () => {
  assert.deepEqual(historyFor(HALLONVIK_CHANNEL_ID, TODAY)!.tradeApplications, apps)
  assert.ok(isApplicationList(JSON.parse(JSON.stringify(apps))))
  assert.deepEqual(apps.map((app) => [app.id, app.status, app.business.industry]), [
    ['ta-7001', 'Pending', 'Grocery chain'],
    ['ta-7002', 'Pending', 'Convenience stores'],
    ['ta-7003', 'Info requested', 'Cinema chain'],
    ['ta-7004', 'Approved', 'Candy shop'],
    ['ta-7005', 'Rejected', 'Food importer'],
  ])
  for (const app of apps) {
    assert.equal(app.channelId, HALLONVIK_CHANNEL_ID)
    assert.match(app.applicant.email, /^[a-z.]+@example\.com$/)
    assert.match(app.business.website, /^(https:\/\/[a-z]+\.example)?$/)
    assert.equal(app.termsVersion, '2026-12')
    assert.ok(app.submittedAt < `${TODAY}T00:00:00Z`, 'sent before today')
    // What it sent would pass the store's form today: a phone number and a tax ID.
    assert.deepEqual(applicationErrors({ ...app, termsAccepted: true }, HALLONVIK_TRADE_SETTINGS), {}, app.id)
  }
  assert.equal(new Set(apps.map((app) => app.applicant.email)).size, 5)
  // The grocery chain's deliveries go to its central warehouse.
  assert.match(apps[0]!.notes ?? '', /central warehouse/)

  const [, , cinema, shop, importer] = apps
  assert.equal(cinema!.infoRequests.length, 1)
  assert.match(cinema!.infoRequests[0]!.question, /\?/)
  assert.equal(shop!.customerGroup, WHOLESALE_GROUP)
  assert.match(shop!.approvalMessage ?? '', /\$500/)
  // The importer is told why, and where to go instead.
  assert.equal(importer!.rejection?.shared, true)
  assert.equal(rejectionForApplicant(importer!)!.reason, 'Not a business we supply')
  assert.match(rejectionForApplicant(importer!)!.message ?? '', /export team/)
  assert.match(applyProblem(apps, HALLONVIK_TRADE_SETTINGS, HALLONVIK_CHANNEL_ID, importer!.applicant.email, TODAY) ?? '', /^You can apply again from /)
})

test('the approved buyer is a pick and mix shop, not the shopper the checkout is filled in with', () => {
  assert.equal(tradeBuyer(apps, HALLONVIK_CHANNEL_ID, HALLONVIK_TRADE_BUYER_EMAIL)?.id, 'ta-7004')
  assert.notEqual(HALLONVIK_TRADE_BUYER_EMAIL, snapshot.checkout.shopper.email)
  assert.notEqual(HALLONVIK_TRADE_BUYER_EMAIL, checkoutProfile('USD').shopper.email)
  assert.equal(tradeBuyer(apps, HALLONVIK_CHANNEL_ID, snapshot.checkout.shopper.email), undefined)
  assert.deepEqual(apps.filter((app) => tradeBuyer(apps, HALLONVIK_CHANNEL_ID, app.applicant.email)).map((app) => app.id), ['ta-7004'])
})

test('the catalogue prices are the trade prices: no price list, no discount, and so no "Trade price" label', () => {
  assert.deepEqual(snapshot.trade!.priceLists, [])
  assert.equal(tradeDiscountFor(snapshot.trade!.priceLists, home, WHOLESALE_GROUP, TODAY), 0)
  for (const product of snapshot.products) {
    // At 0% the buyer is shown the product as it is: no usual price beside it, so no card or page says "Trade price".
    const shown = withTradePrices(product, 0, snapshot.market.currency)
    assert.equal(shown, product, product.name)
    assert.equal(retailPriceFor(shown, shown.price), null, product.name)
    assert.equal(pagePrice(shown, undefined, { hasOptions: false }).kind, 'plain', product.name)
  }
})

test('a store that takes Hallonvik as its theme is trade-only too, with none of the applications', () => {
  const garage: SalesChannel = { ...home, id: 'test-garage', name: 'Test Garage', webStore: { ...home.webStore!, domain: 'test-garage.example', blueprint: { original: 'hallonvik', slot: 10 } } }
  const copy = snapshotFor(garage, 'hallonvik', TODAY)
  assert.deepEqual(copy.trade!.settings, HALLONVIK_TRADE_SETTINGS)
  assert.deepEqual(copy.trade!.priceLists, [])
  assert.equal(historyFor('test-garage', TODAY), undefined)
})
