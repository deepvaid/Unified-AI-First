// Da Vinci's list of places (src/davinci/places.ts) and how a request is matched to one
// (src/davinci/wayfinding.ts): every menu page is a place with a sentence about it, and
// the requests people make find the page they mean.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PLACES, PLACE_NOTES, matchPlaces, menuTrails, placeById } from '../../src/davinci/places.ts'
import { asksTheWay, tourAsked, wayTo } from '../../src/davinci/wayfinding.ts'

test('every page of the side menu and of Settings is a place, with a sentence about it', () => {
  const trails = menuTrails()
  assert.ok(trails.length >= 85, `the menus list ${trails.length} pages`)
  for (const trail of trails) {
    assert.ok(PLACE_NOTES[trail], `${trail}: no note. Add it to PLACE_NOTES in src/davinci/places.ts.`)
  }
  // And no note is left behind for a page the menus no longer have.
  for (const trail of Object.keys(PLACE_NOTES)) assert.ok(trails.includes(trail), `${trail}: a note for a page no menu has`)
})

test('a place has an id of its own, a sentence that ends, and a page for any account', () => {
  assert.equal(new Set(PLACES.map((place) => place.id)).size, PLACES.length)
  for (const place of PLACES) {
    assert.match(place.id, /^[a-z0-9/-]+$/, place.id)
    assert.match(place.about, /^[A-Z].{20,170}\.$/s, `${place.trail}: one plain sentence`)
    assert.ok(place.label && place.trail.includes('›') || place.trail === 'Apps', place.trail)
    const target = place.to('2000290')
    if (typeof target === 'string') assert.ok(target.startsWith('/') && target.includes('2000290') && !target.includes('{'), `${place.id}: ${target}`)
    else assert.equal(target.params?.accountId, '2000290', place.id)
    for (const word of place.words) assert.equal(word, word.toLowerCase(), `${place.id}: "${word}" in lower case`)
  }
  assert.equal(placeById('analytics/profit')?.label, 'Profit')
  assert.equal(placeById('nowhere'), undefined)
})

test('a page whose menu title says little alone is named with what it belongs to', () => {
  const labels = PLACES.map((place) => place.label)
  for (const vague of ['Overview', 'Home', 'Manage', 'Live', 'General', 'Select sales channel']) assert.ok(!labels.includes(vague), vague)
  assert.equal(new Set(labels).size, labels.length, 'no two places share a name')
})

const found = (text: string): string[] => matchPlaces(text).map((place) => place.id)

test('a request finds the page it names, by its label or by what people call it', () => {
  const rows: [string, string[]][] = [
    ['take me to orders', ['commerce/orders/sales-orders']],
    ['Go to the profit report', ['analytics/profit']],
    ['where is the dashboard', ['dashboards/home']],
    ['where do I see profit by channel?', ['analytics/profit']],
    ['open the price lists', ['commerce/b2b/price-lists']],
    ['where are the trade applications', ['commerce/b2b/business-applications']],
    ['where are the business applications', ['commerce/b2b/business-applications']],
    ['take me to failed renewals', ['commerce/subscriptions/subscribers/failed-renewals']],
    ['show me renewals on hold', ['commerce/subscriptions/subscribers/on-hold']],
    ['where is Amazon', ['commerce/sales-channels/marketplaces']],
    ['go to draft orders', ['commerce/orders/draft-orders']],
    ['open my contacts', ['cdp/all-contacts']],
    ['take me to segments', ['cdp/segments']],
    ['where is inventory', ['products/inventory']],
    ['open stocktakes', ['products/stocktakes']],
    ['where is cycle count', ['products/stocktakes']],
    ['go to email campaigns', ['marketing/campaigns/email-campaigns']],
    ['take me to journeys', ['marketing/automation/journeys']],
    ['where are landing pages', ['marketing/acquisition/landing-pages']],
    ['open the sales channels', ['commerce/sales-channels']],
    ['where do I find coupons', ['commerce/promotions/promotions']],
    ['take me to the POS', ['retail/pos-preview']],
    ['where are payouts', ['maropay/payouts']],
    ['go to disputes', ['maropay/disputes']],
    ['open the tickets', ['service/tickets']],
    ['where are chatbots', ['da-vinci-ai/chatbots']],
    ['take me to billing', ['settings/account-billing']],
    ['where do I find the audit log', ['settings/audit-log']],
    ['where is dns setup', ['settings/dns-setup']],
    ['go to maropay settings', ['maropay/settings']],
    ['take me to subscription settings', ['commerce/subscriptions/settings']],
    ['where is what’s new', ['help-menu/whats-new']],
  ]
  for (const [text, ids] of rows) assert.deepEqual(found(text), ids, text)
})

test('two pages that fit as well as each other are both offered; nothing fits, nothing is offered', () => {
  assert.deepEqual(found('take me to subscriptions'), ['commerce/subscriptions/subscribers', 'commerce/subscriptions/plans'])
  assert.deepEqual(found('where are transactions'), ['retail/transactions', 'maropay/transactions'])
  assert.deepEqual(found('take me to the moon'), [])
  assert.deepEqual(found(''), [])
  // The longer name wins: "maropay settings" is not Settings.
  assert.deepEqual(found('settings'), ['account-menu/all-settings'])
})

test('asking the way: a request that can only mean a page, one that may, and one that does not', () => {
  for (const text of ['Take me to orders', 'go to profit', 'Open the price lists', 'Where is the audit log?', 'where are my segments', 'Where do I find coupons', 'How do I get to billing?', 'navigate to journeys', 'which page has payouts']) {
    assert.equal(asksTheWay(text), 'hard', text)
  }
  for (const text of ['Where do I see profit by channel?', 'where can I see revenue by channel', 'show me the orders page', 'open orders']) {
    assert.equal(asksTheWay(text), 'soft', text)
  }
  for (const text of ['How’s revenue this week?', 'Show me orders', 'Draft a flash sale campaign for my VIPs', 'How do I run a campaign?', 'What needs my attention today?', 'profit']) {
    assert.equal(asksTheWay(text), null, text)
  }
  // No way asked, no place: a page's name alone is not a request to go there.
  assert.deepEqual(wayTo('profit', 'soft'), [])
  assert.deepEqual(wayTo('where can I see revenue by channel', 'hard'), [], 'a soft ask is not taken as a hard one')
  assert.deepEqual(wayTo('where can I see profit', 'soft').map((place) => place.id), ['analytics/profit'])
})

test('asking for a tour: shown around, or how one thing works', () => {
  assert.deepEqual(tourAsked('Show me around'), { tour: null })
  assert.deepEqual(tourAsked('Give me a tour'), { tour: null })
  assert.deepEqual(tourAsked('take the tour of profit'), { tour: 'profit' })
  assert.deepEqual(tourAsked('How does B2B ordering work?'), { tour: 'b2b' })
  assert.deepEqual(tourAsked('walk me through subscriptions'), { tour: 'subscriptions' })
  assert.deepEqual(tourAsked('show me how marketplaces work'), { tour: 'marketplaces' })
  assert.deepEqual(tourAsked('how do trade accounts work'), { tour: 'b2b' })
  assert.deepEqual(tourAsked('how do business accounts work'), { tour: 'b2b' })
  // How something else works is a question for the advisor, not a tour.
  for (const text of ['How does segmentation work?', 'Walk me through creating a campaign', 'How’s revenue this week?', 'take me to orders']) {
    assert.equal(tourAsked(text), null, text)
  }
  // A shop can sell tours too.
  for (const text of ['Show me the tours', 'start a tour', 'list the tours']) assert.deepEqual(tourAsked(text), { tour: null }, text)
  for (const text of ['start a tour campaign for march', 'show me tour sales by month', 'list the tour orders from yesterday', 'give me tour ideas', "don't start the tour"]) assert.equal(tourAsked(text), null, text)
})

test('tax alone is the page of tax categories; an email, a coupon or an amount of tax is not', () => {
  for (const text of ['take me to tax', 'where are my tax settings', 'take me to tax categories']) assert.deepEqual(matchPlaces(text).map(({ id }) => id), ['commerce/products/tax-categories'], text)
  for (const text of ["where's the tax day email", 'take me to the tax day coupon', 'where can i see how much vat we owe', 'where is my tax refund']) assert.deepEqual(matchPlaces(text), [], text)
})

test('a plural or a slip of the keyboard still finds the page, and only when nothing fits as written', () => {
  const ids = (text: string) => matchPlaces(text).map((place) => place.id)
  assert.deepEqual(ids('go to setings'), ['account-menu/all-settings'])
  assert.deepEqual(ids('take me to order'), ['commerce/orders/sales-orders'])
  assert.deepEqual(ids('take me to the invetory page please'), ['products/inventory'])
  assert.deepEqual(ids('take me to the theme editor'), ['commerce/sales-channels/your-store'])
  assert.deepEqual(ids('go to sales by channel'), [])
  assert.deepEqual(ids('take me to the moon'), [])
})
