// What the app bar's search finds (src/navigation/appSearch.ts): every page of the menu, and records.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SEARCH_PAGES, SUGGESTED_PAGES, searchPages, searchRecords } from '../../src/navigation/appSearch.ts'

const first = (query: string) => searchPages(query, 5)[0]?.trail

test('a page is found by its name in the menu', () => {
  const found: Record<string, string> = {
    Inventory: 'Products › Inventory', Journeys: 'Marketing › Automation › Journeys', Products: 'Products › Products',
    'Landing pages': 'Marketing › Acquisition › Landing Pages', Subscribers: 'Commerce › Subscriptions › Subscribers',
    Coupons: 'Commerce › Promotions › Promotions', Notifications: 'Bell › See all', Merchandising: 'Merchandise › Select sales channel',
    Billing: 'Settings › Account & Billing', Segments: 'CDP › Segments', Orders: 'Commerce › Orders › Sales Orders',
  }
  for (const [query, trail] of Object.entries(found)) assert.equal(first(query), trail, query)
  for (const page of SEARCH_PAGES) assert.ok(searchPages(page.label, 8).some((hit) => hit.label === page.label), page.trail)
})

test('part of a word finds it too, and nonsense finds nothing', () => {
  assert.equal(first('inven'), 'Products › Inventory')
  assert.ok(searchPages('reports', 8).length > 3)
  assert.deepEqual(searchPages('zzzz', 5), [])
  assert.deepEqual(searchPages('  ', 5), [])
})

test('the suggestions are pages the app has', () => {
  for (const id of SUGGESTED_PAGES) assert.ok(SEARCH_PAGES.some((page) => page.id === id), id)
})

test('records are found by every word typed, a few at a time', () => {
  const people = ['Elsa Norberg', 'Elsa Nord', "Liam O'Connor", 'Nora Elsa']
  const find = (query: string, limit = 5) => searchRecords(people, query, limit, (name) => name)
  assert.deepEqual(find('elsa nor'), ['Elsa Norberg', 'Elsa Nord', 'Nora Elsa'])
  assert.deepEqual(find('elsa', 1), ['Elsa Norberg'])
  assert.deepEqual(find('oconnor'), ["Liam O'Connor"])
  assert.deepEqual(find('e'), [], 'one letter is too little')
  assert.deepEqual(searchRecords(['108288'], '#108288', 5, (n) => n), ['108288'])
})
