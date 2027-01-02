// What a merchant is helped with in the app store and the agency directory (src/partners/): the nearest apps when a
// search finds none, the order of the filters, the way back to a search, and the first email to an agency.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { AppQuery } from '../../src/partners/appStore.ts'
import { STORE_GOALS, bareAddress, closestApps, everyApp, findApps, inAppStore, storeFront } from '../../src/partners/appStore.ts'
import { APP_CATEGORIES, storesAt } from '../../src/partners/apps.ts'
import { DIRECTORY_FILTERS, TIER_NOTE, agencySorts } from '../../src/partners/directory.ts'
import { PARTNER_TIERS } from '../../src/partners/model.ts'
import { ALL_PARTNERS, seedRecord } from '../../src/partners/seeds.ts'
import { listBehind, mailToAgency, searchBehind } from '../../src/partners/visitor.ts'
import type { StoreCountry } from '../../src/partners/where.ts'
import { STORE_COUNTRIES, countryOf, storesIn, topAppsIn } from '../../src/partners/where.ts'

const TODAY = new Date(2026, 11, 31, 10)
const made = ALL_PARTNERS.flatMap((company) => seedRecord(company.id, TODAY).apps.map((app) => ({ app, company })))
const closest = (text: string, more: Partial<AppQuery> = {}) => closestApps(made, { ...everyApp(), text, ...more }).map(({ app }) => app.name)

test('a search in the shop owner’s own words shows the apps that come closest', () => {
  for (const text of ['delivery date', 'pick a delivery date', 'Let customers choose a delivery date!']) assert.equal(closest(text)[0], 'Slotwise Delivery', text)
  assert.deepEqual(closest('live chat'), [], '"live" is not the end of "delivery", and the one chat is frozen')
  assert.equal(closest('i need an app to win back customers who left')[0], 'Winback Letters')
  assert.ok(closest('customers order stock at the store').length <= 3)
  assert.ok(!closest('print shipping labels for a day').includes('Packline Labels'), 'approved is not live yet')
})

test('nothing comes closest when no word fits, or when an app has them all', () => {
  assert.deepEqual(closest('quickbooks'), [])
  assert.deepEqual(closest('to my for'), [], 'little words say nothing')
  assert.deepEqual(closest(''), [])
  assert.deepEqual(closest('gift message'), [])
  assert.deepEqual(findApps(made, { ...everyApp(), text: 'gift message', category: 'Marketing' }), [])
  assert.deepEqual(closest('gift message', { category: 'Marketing' }), [], 'it is the category that hides the app')
})

test('the closest apps keep to the filters, and to the chosen order when they are as close', () => {
  assert.deepEqual(closest('delivery date', { free: true }), ['Parcelwatch Tracking'])
  assert.deepEqual(closest('delivery date', { category: 'Marketing' }), [])
  assert.deepEqual(closest('stock levels').slice(0, 2), ['Bundlewright', 'Stocktide Forecast'], 'most used first')
})

test('the front of the store leads with the three most used apps, and has every live app under one goal', () => {
  const { top, goals } = storeFront(made)
  assert.deepEqual(top.map(({ app }) => app.name), ['Starling Reviews', 'Punchcard Club', 'Parcelwatch Tracking'])
  const shown = goals.flatMap((goal) => goal.apps).map(({ app }) => app.id)
  assert.deepEqual([...shown].sort(), inAppStore(made).map(({ app }) => app.id).sort())
  assert.deepEqual(STORE_GOALS.flatMap((goal) => goal.categories).sort(), [...APP_CATEGORIES].sort(), 'every category is in one goal')
  assert.deepEqual(storeFront([]), { top: [], goals: [] })
})

test('each country has top apps of its own, never with more stores than the app has', () => {
  const names = (country: StoreCountry) => topAppsIn(made, country).map(({ app }) => app.name)
  assert.deepEqual(names('Spain').slice(0, 2), ['Parcelwatch Tracking', 'Slotwise Delivery'])
  assert.equal(names('New Zealand')[0], 'Ledgerline Sync')
  assert.ok(!names('Spain').includes('Ledgerline Sync'), 'nobody there has it')
  for (const country of STORE_COUNTRIES) {
    const top = topAppsIn(made, country)
    assert.ok(top.length >= 5 && top.every((one, index) => one.stores > 0 && one.stores <= (top[index - 1]?.stores ?? Infinity)), country)
  }
  for (const { app } of inAppStore(made)) {
    const there = STORE_COUNTRIES.reduce((total, country) => total + storesIn(app, country), 0)
    assert.ok(there > 0 && there <= storesAt(app), app.name)
  }
  assert.deepEqual(topAppsIn([], 'Spain'), [])
})

test('the browser’s time zone says which country comes first', () => {
  assert.deepEqual(['Europe/Madrid', 'Atlantic/Canary', 'America/Toronto', 'Australia/Perth', 'Asia/Kolkata', 'America/New_York', 'Asia/Tokyo', ''].map(countryOf),
    ['Spain', 'Spain', 'Canada', 'Australia', 'India', 'United States', 'United States', 'United States'])
})

test('what a shop owner knows is asked first, and a search changes the name of the first order', () => {
  assert.deepEqual(DIRECTORY_FILTERS.slice(0, 2).map((one) => one.label), ['Service', 'Country'])
  assert.equal(DIRECTORY_FILTERS.at(-1)!.id, 'tiers')
  assert.deepEqual(agencySorts('').map((one) => one.title), ['Highest tier', 'Best rated', 'Lowest price', 'Name'])
  assert.deepEqual(agencySorts('  '), agencySorts(''))
  assert.deepEqual(agencySorts('a redesign').map((one) => one.title), ['Best match', 'Best rated', 'Lowest price', 'Name'])
  const places = [...PARTNER_TIERS].reverse().map((tier) => TIER_NOTE.indexOf(tier))
  assert.ok(places.every((place, index) => place > (places[index - 1] ?? 0)), 'the highest tier is named first')
})

test('a page leads back to the search it was opened from, and to nothing else', () => {
  assert.equal(searchBehind('/agencies?countries=Canada', '/agencies'), '/agencies?countries=Canada')
  assert.equal(searchBehind('/apps?q=delivery', '/apps'), '/apps?q=delivery')
  for (const back of ['/agencies', '/agencies?sort=name']) assert.ok(listBehind(back, '/agencies'), back)
  for (const back of ['/agencies/larkfield-digital', '/apps', null, undefined]) assert.ok(!listBehind(back, '/agencies'), String(back))
  for (const back of ['/agencies', '/agencies/larkfield-digital?x=1', '/apps?q=delivery', null, undefined]) assert.equal(searchBehind(back, '/agencies'), undefined, String(back))
})

test('an email to an agency says who writes and where it was found', () => {
  const link = new URL(mailToAgency('Pine & Paddle', 'hello@pine.example'))
  assert.equal(link.protocol + link.pathname, 'mailto:hello@pine.example')
  assert.equal(link.searchParams.get('subject'), 'Scooter Village is looking for an agency')
  assert.equal(link.searchParams.get('body'), 'Hello Pine & Paddle, we found you in the Maropost agency directory. We need help with ')
  assert.ok(!link.search.includes('+'), 'a mail program shows a plus as a plus')
  assert.equal(bareAddress('https://www.quillmark.example/slotwise/set-up'), 'quillmark.example/slotwise/set-up')
})
