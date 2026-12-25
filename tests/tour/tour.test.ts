// The guided tours' rules (src/tour/tour.ts): which tour a link names, each tour's steps and
// the pages they open, where a tab is in one, and what the tab keeps.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MARKETPLACES } from '../../src/marketplace/catalog.ts'
import { EBAY_CHANNEL_ID, AMAZON_CHANNEL_ID, seededMarketplaceChannels } from '../../src/marketplace/seeds.ts'
import {
  B2B_TOUR, MARKETPLACES_TOUR, PROFIT_TOUR, SUBSCRIPTIONS_TOUR, TOUR_KEY, allTours, backward, currentStep, forward, offered, readTour,
  resized, started, stepCount, tourFor, tourFromQuery, writeTour,
} from '../../src/tour/tour.ts'
import type { TourId, TourProgress } from '../../src/tour/tour.ts'
import { TORQLINE_CHANNEL_ID, TORQLINE_TRADE_DISCOUNT_PCT, TORQLINE_TRADE_SETTINGS } from '../../src/storefront/torqlineDemo.ts'
import { VITAHEAL_CHANNEL_ID, VITAHEAL_STARTER_KIT_ID, vitahealProducts, vitahealSubscriptions } from '../../src/storefront/vitahealDemo.ts'
import { productHandle } from '../../src/storefront/handles.ts'

const TOUR_IDS: TourId[] = ['b2b', 'company', 'profit', 'marketplaces', 'subscriptions', 'merchandising']
const ROUTES = readFileSync(new URL('../../src/router/index.ts', import.meta.url), 'utf8')

function tab() {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value) },
    removeItem: (key: string) => { data.delete(key) },
  }
}

const blocked = {
  getItem: (): string | null => { throw new Error('blocked') },
  setItem: () => { throw new Error('blocked') },
  removeItem: () => { throw new Error('blocked') },
}

test('a link names a tour with ?tour=, however it is typed; anything else names none', () => {
  for (const id of TOUR_IDS) {
    assert.equal(tourFromQuery(id), id)
    assert.equal(tourFromQuery(` ${id.toUpperCase()} `), id)
  }
  assert.equal(tourFromQuery('b2b'), 'b2b')
  assert.equal(tourFromQuery('B2B'), 'b2b')
  assert.equal(tourFromQuery(' b2b '), 'b2b')
  assert.equal(tourFromQuery(['b2b', 'other']), 'b2b')
  for (const other of ['', 'b2c', 'toString', 'constructor', '__proto__', '<b>b2b</b>', null, undefined, 7, {}]) {
    assert.equal(tourFromQuery(other), null, String(other))
  }
})

test('both trade tours share the applicant and merchant review before checkout', () => {
  assert.equal(tourFor('b2b'), B2B_TOUR)
  assert.equal(B2B_TOUR.channelId, TORQLINE_CHANNEL_ID)
  assert.deepEqual(B2B_TOUR.steps.slice(1, 10), tourFor('company').steps.slice(0, 9))
  assert.deepEqual(B2B_TOUR.steps.filter(s => !s.review).map(s => s.id),
    ['store', 'prices', 'quick-order', 'checkout', 'order'])
  for (const tour of [B2B_TOUR, tourFor('company')]) {
    assert.match(tour.steps.find(s => s.to.name === 'StorefrontQuickOrder')!.body, /Add to cart/)
  }
})

test('there are six tours, each named, pitched and closed, with short steps of its own', () => {
  assert.deepEqual(allTours().map((tour) => [tour.id, tour.name, tour.steps.length]), [
    ['b2b', 'B2B tour', 14], ['company', 'B2B company tour', 23], ['profit', 'Profit tour', 5], ['marketplaces', 'Marketplaces tour', 5], ['subscriptions', 'Subscriptions tour', 6],
    ['merchandising', 'Merchandising tour', 12],
  ])
  for (const tour of allTours()) {
    assert.equal(tourFor(tour.id), tour)
    assert.match(tour.name, / tour$/, 'the button reads "Start the … tour"')
    assert.ok(tour.pitch.length > 40 && tour.pitch.length <= 130, `${tour.id}: a one-line pitch (${tour.pitch.length})`)
    assert.ok(tour.line.length > 40 && tour.line.length <= 72, `${tour.id}: a short line for the list (${tour.line.length})`)
    assert.ok(tour.closing.title && tour.closing.body.length <= 160, `${tour.id}: a closing card`)
    assert.equal(new Set(tour.steps.map((step) => step.id)).size, tour.steps.length, `${tour.id}: step ids are its own`)
    for (const step of tour.steps) {
      assert.ok(step.title.length <= 40, `${tour.id}/${step.id}: a short title`)
      assert.ok(step.body.length <= 190, `${tour.id}/${step.id}: two sentences or so (${step.body.length})`)
      assert.doesNotMatch(`${step.title} ${step.body}`, /[<>{}]/, `${tour.id}/${step.id}: plain words`)
    }
  }
})

test('every step opens a page the app has, and a Storefront step belongs to a tour with a store', () => {
  for (const tour of allTours()) {
    for (const step of tour.steps) {
      assert.ok(ROUTES.includes(`name: '${step.to.name}'`), `${tour.id}/${step.id}: route ${step.to.name}`)
      if (step.side === 'Storefront') {
        assert.ok(tour.channelId || tour.sampleTrial, `${tour.id}/${step.id}: a store to open`)
        assert.match(step.to.name, /^Storefront/, `${tour.id}/${step.id}`)
      } else {
        assert.doesNotMatch(step.to.name, /^Storefront/, `${tour.id}/${step.id}`)
      }
      // The account is the app's to fill in.
      assert.equal(step.to.params?.accountId, undefined)
    }
  }
  assert.equal(PROFIT_TOUR.channelId, undefined, 'a tour of the admin alone')
  assert.equal(MARKETPLACES_TOUR.channelId, undefined)
  assert.equal(SUBSCRIPTIONS_TOUR.channelId, VITAHEAL_CHANNEL_ID)
})

test('the Profit tour stays on the report\'s statement: the statement, net income with sample costs, then by channel and by location', () => {
  // The report opens on its Overview; a step says which view it is about (a split opens the statement too).
  assert.deepEqual(PROFIT_TOUR.steps.map((step) => [step.id, step.to.name, step.to.query?.tab ?? step.to.query?.by ?? '', step.setup ?? '']), [
    ['statement', 'ProfitReport', 'statement', ''],
    ['sources', 'ProfitReport', 'statement', ''],
    ['net-income', 'ProfitReport', 'statement', 'fillProfitSample'],
    ['channels', 'ProfitReport', 'channel', ''],
    ['locations', 'ProfitReport', 'location', ''],
  ])
  assert.ok(PROFIT_TOUR.steps.every((step) => step.side === 'Admin'))
})

test('the Marketplaces tour says what the seeded channels show: eBay with three rejected listings, Amazon healthy', () => {
  const channels = seededMarketplaceChannels(Date.parse('2026-12-09T12:00:00Z'))
  const ebay = channels.find((channel) => channel.id === EBAY_CHANNEL_ID)!
  const amazon = channels.find((channel) => channel.id === AMAZON_CHANNEL_ID)!
  assert.deepEqual([ebay.status, ebay.marketplace!.failing, amazon.status, amazon.marketplace!.failing], ['sync_issue', 3, 'connected', 0])
  const [list, issue, retry, orders, connect] = MARKETPLACES_TOUR.steps
  assert.deepEqual([list!.to.name, list!.to.query], ['SalesChannels', { tab: 'marketplace' }])
  assert.deepEqual([issue!.to.name, issue!.to.params, issue!.to.query, issue!.setup], ['SalesChannelDetail', { channelId: EBAY_CHANNEL_ID }, undefined, 'noteListingsRetried'])
  assert.match(issue!.body, /rejected a few listings/)
  assert.deepEqual([retry!.to.params, retry!.to.query, retry!.setup], [{ channelId: EBAY_CHANNEL_ID }, { tab: 'products', status: 'failed' }, 'noteListingsRetried'])
  assert.equal(retry!.resolve, 'rejectedListings')
  assert.deepEqual([orders!.to.params, orders!.to.query], [{ channelId: AMAZON_CHANNEL_ID }, { tab: 'orders' }])
  assert.deepEqual([connect!.to.name, connect!.to.query], ['CreateSalesChannel', { type: 'marketplace' }])
  // The marketplaces it says are offered are offered.
  for (const brand of ['Walmart', 'TikTok Shop', 'Temu']) {
    assert.ok(connect!.body.includes(brand) && MARKETPLACES.some((marketplace) => marketplace.brandLabel === brand), brand)
  }
})

test('the Subscriptions tour says what Vitaheal is seeded with: the kit, Maya Reyes out of stock, Henry Walsh subscribed', () => {
  const contracts = vitahealSubscriptions('2026-12-09')
  const [kit, plans, failed, fix, account, settings] = SUBSCRIPTIONS_TOUR.steps
  const starter = vitahealProducts().find((product) => product.id === VITAHEAL_STARTER_KIT_ID)!
  assert.equal(kit!.to.params!.handle, productHandle(starter))
  assert.ok(kit!.body.includes(starter.name) && starter.purchaseOption === 'subscription')
  assert.equal(plans!.to.name, 'SubscriptionPlans')
  assert.equal(failed!.to.name, 'Subscribers')

  const maya = contracts.find((contract) => contract.id === fix!.to.params!.subscriptionId)!
  assert.deepEqual([maya.customer.name, maya.status, maya.failure?.reason], ['Maya Reyes', 'Payment failed', 'out_of_stock'])
  assert.ok(fix!.body.includes('Maya Reyes') && fix!.body.includes('out of stock'))
  assert.equal(fix!.setup, 'noteRenewalFixed')

  assert.deepEqual([account!.to.name, account!.setup], ['StorefrontAccount', 'signInSubscriber'])
  const henry = contracts.find((contract) => contract.customer.email === SUBSCRIPTIONS_TOUR.shopper!.email)!
  assert.deepEqual([henry.customer.name, henry.status, henry.productId], [SUBSCRIPTIONS_TOUR.shopper!.name, 'Active', VITAHEAL_STARTER_KIT_ID])
  assert.equal(settings!.to.name, 'SubscriptionSettings')
})

test('what the B2B steps say about the store is what the store is seeded with', () => {
  const said = B2B_TOUR.steps.map((step) => step.body).join(' ')
  assert.ok(said.includes(`${TORQLINE_TRADE_DISCOUNT_PCT}% less`))
  assert.ok(said.includes(`$${TORQLINE_TRADE_SETTINGS.minOrder}`))
  assert.equal(TORQLINE_TRADE_SETTINGS.bankTransfer, true)
})

test('offered, then started, then step by step to the closing card; back from there to the last step', () => {
  let at: TourProgress = offered('b2b')
  assert.deepEqual(at, { id: 'b2b', status: 'offered', step: 0, small: false })
  assert.equal(currentStep(at), null)
  assert.equal(forward(at), at, 'an offer has no next step')
  assert.equal(backward(at), at)

  at = started(at)
  assert.equal(currentStep(at)?.id, 'store')
  assert.equal(stepCount(at), '1 of 14')
  assert.equal(backward(at).step, 0, 'the first step stays')

  const seen: string[] = []
  while (at.status === 'running') {
    seen.push(currentStep(at)!.id)
    at = forward(at)
  }
  assert.deepEqual(seen, B2B_TOUR.steps.map((step) => step.id))
  assert.deepEqual([at.status, at.step], ['finished', 13])
  assert.equal(currentStep(at), null)
  assert.equal(forward(at), at)

  at = backward(at)
  assert.deepEqual([at.status, currentStep(at)?.id], ['running', 'order'])
  assert.equal(backward(at).step, 12)
})

test('a shrunk card opens again when the step changes', () => {
  const small = resized(started(offered('b2b')), true)
  assert.equal(small.small, true)
  assert.equal(forward(small).small, false)
  assert.equal(backward(forward(small)).small, false)
  assert.equal(resized(small, false).small, false)
})

test('the tab keeps where the tour is, and forgets it when it ends', () => {
  const storage = tab()
  assert.equal(readTour(storage), null)
  const at = forward(started(offered('b2b')))
  writeTour(storage, at)
  assert.deepEqual(readTour(storage), at)
  assert.ok(storage.data.has(TOUR_KEY))
  writeTour(storage, null)
  assert.equal(readTour(storage), null)
  assert.equal(storage.data.has(TOUR_KEY), false)
})

test('a saved value that is not a step of a tour is not read back', () => {
  const storage = tab()
  for (const saved of [
    'nonsense', '{}', 'null', '[]',
    JSON.stringify({ id: 'b2c', status: 'running', step: 0, small: false }),
    JSON.stringify({ id: 'b2b', status: 'paused', step: 0, small: false }),
    JSON.stringify({ id: 'b2b', status: 'running', step: 14, small: false }),
    JSON.stringify({ id: 'b2b', status: 'running', step: -1, small: false }),
    JSON.stringify({ id: 'b2b', status: 'running', step: 1.5, small: false }),
    JSON.stringify({ id: 'b2b', status: 'running', step: 1, small: 'yes' }),
    JSON.stringify({ id: 'constructor', status: 'running', step: 0, small: false }),
  ]) {
    storage.data.set(TOUR_KEY, saved)
    assert.equal(readTour(storage), null, saved)
  }
  // Earlier sequences had other steps at the same place: the first had seven, the one before this asked the applicant a question.
  storage.data.set(TOUR_KEY, JSON.stringify({ id: 'b2b', status: 'running', step: 2, small: true }))
  assert.equal(readTour(storage), null)
  storage.data.set(TOUR_KEY, JSON.stringify({ id: 'b2b', status: 'running', step: 2, small: true, version: 3 }))
  assert.equal(readTour(storage), null)
  // Only the fields the tour knows are kept.
  storage.data.set(TOUR_KEY, JSON.stringify({ id: 'b2b', status: 'running', step: 2, small: true, version: 4, extra: '<script>' }))
  assert.deepEqual(readTour(storage), { id: 'b2b', status: 'running', step: 2, small: true })
})

test('a browser that blocks storage, or has none, keeps nothing and does not throw', () => {
  assert.equal(readTour(blocked), null)
  assert.doesNotThrow(() => writeTour(blocked, offered('b2b')))
  assert.doesNotThrow(() => writeTour(blocked, null))
  assert.equal(readTour(undefined), null)
  assert.doesNotThrow(() => writeTour(undefined, offered('b2b')))
})

test('every tour runs from its first step to its closing card, and a saved step of one is not read as another\'s', () => {
  for (const tour of allTours()) {
    let at: TourProgress = started(offered(tour.id))
    assert.equal(stepCount(at), `1 of ${tour.steps.length}`)
    const seen: string[] = []
    while (at.status === 'running') {
      seen.push(currentStep(at)!.id)
      at = forward(at)
    }
    assert.deepEqual(seen, tour.steps.map((step) => step.id), tour.id)
    assert.deepEqual([at.status, at.step], ['finished', tour.steps.length - 1])
  }
  // Step 7 of 7 exists in the B2B tour only: saved under a five-step tour it is not a step.
  const storage = tab()
  storage.data.set(TOUR_KEY, JSON.stringify({ id: 'profit', status: 'running', step: 6, small: false }))
  assert.equal(readTour(storage), null)
  storage.data.set(TOUR_KEY, JSON.stringify({ id: 'profit', status: 'running', step: 4, small: false }))
  assert.deepEqual(readTour(storage), { id: 'profit', status: 'running', step: 4, small: false })
})

test('the company tour follows both sides of a Dublin purchase and ends back with the admin', () => {
  const tour = tourFor('company')
  assert.equal(tour.channelId, TORQLINE_CHANNEL_ID)
  assert.equal(tourFromQuery('company'), tour.id)
  assert.deepEqual(tour.steps.slice(0, 9).map(step => step.review),
    ['apply', 'validation', 'verify', 'pending', 'queue', 'decision', 'approval', 'reject', 'rejected'])
  assert.deepEqual(tour.steps.filter(s => s.setup).map(s => s.setup),
    ['companyAdmin', 'companyAdmin', 'shopBuyer', 'shopCheckout', 'shopCheckout', 'companyAdmin', 'companyAdmin', 'companyAdmin'])
  assert.equal(tour.steps.find(s => s.id === 'payment')?.resolve, 'companyInvoice')
  assert.equal(tour.steps.at(-1)?.to.query?.orders, 'company')
})
