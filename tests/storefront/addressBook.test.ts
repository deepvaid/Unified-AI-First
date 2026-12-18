// A trade buyer's saved addresses at checkout (src/storefront/addressBook.ts, MCB-12397):
// which picker an address book gets, the search, the groups and their order and how a
// list is paged, what can't be delivered to or billed, new and edited addresses, the one
// billing address, what a browser kept, Torqline's seeded book for Northside Tire &
// Brake, and every other store's sample account.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  PAGE_SIZE, RECENT_COUNT, SEARCH_FROM, addressErrors, addressGroups, addressLine, addressTitle, asBilling, cannotBill, cannotDeliver,
  countText, firstChoice, firstOfGroups, highlightParts, isAddress, isAddressList, matchesQuery, pickerMode, shownToReach, withAdded, withUpdated, withUsed,
} from '../../src/storefront/addressBook.ts'
import type { SavedAddress } from '../../src/storefront/addressBook.ts'
import { SHOPPER_BOOK_SIZE, TRADE_BOOK_SIZE, sampleAddressBook, sampleBillingAddress } from '../../src/storefront/sampleAddressBooks.ts'
import type { AddressBookOwner } from '../../src/storefront/sampleAddressBooks.ts'
import { TORQLINE_TRADE_BOOK_SIZE, torqlineTradeAddressBook, torqlineTradeBillingAddress } from '../../src/storefront/torqlineDemo.ts'

const US = ['United States', 'Canada']
const at = (id: string, extra: Partial<SavedAddress> = {}): SavedAddress => ({
  id, name: `Person ${id}`, line1: `${id} Main Street`, city: 'Columbus', region: 'OH', postalCode: '43215', country: 'United States', ...extra,
})

test('the picker follows the size of the book: a form, a few choices, then a search', () => {
  assert.equal(pickerMode(0), 'form')
  assert.equal(pickerMode(1), 'cards')
  assert.equal(pickerMode(SEARCH_FROM - 1), 'cards')
  assert.equal(pickerMode(SEARCH_FROM), 'search')
  assert.equal(pickerMode(240), 'search')
})

test('an address reads as company or name, then one line without the home country', () => {
  const a = at('1', { company: 'Buckeye Plumbing', name: 'Yard' })
  assert.equal(addressTitle(a), 'Buckeye Plumbing')
  assert.equal(addressTitle(at('2')), 'Person 2')
  assert.equal(addressLine(a), '1 Main Street, Columbus, OH 43215')
  assert.equal(addressLine({ ...a, city: 'Monterrey', region: 'NL', postalCode: '64000', country: 'Mexico' }), '1 Main Street, Monterrey, NL 64000, Mexico')
})

test('a search matches every word anywhere in the address, in any case', () => {
  const a = at('1', { company: 'Gahanna Towing', name: 'Marcus Hill', postalCode: '43230', city: 'Gahanna' })
  assert.ok(matchesQuery(a, 'gahanna'))
  assert.ok(matchesQuery(a, 'towing 43230'))
  assert.ok(matchesQuery(a, '  MARCUS  '))
  assert.ok(matchesQuery(a, 'united states'))
  assert.ok(!matchesQuery(a, 'towing dayton'))
  assert.ok(matchesQuery(a, ''))
})

test('before a search: default, then the most recent, then the rest A–Z', () => {
  const book = [
    at('z', { company: 'Zeta' }),
    at('d', { company: 'Default Co', isDefault: true, lastUsedAt: '2026-12-12T10:00:00Z' }),
    at('old', { company: 'Old', lastUsedAt: '2026-11-01T10:00:00Z' }),
    at('new', { company: 'New', lastUsedAt: '2026-12-10T10:00:00Z' }),
    at('a', { company: 'Alpha' }),
  ]
  const groups = addressGroups(book)
  assert.deepEqual(groups.map((g) => g.title), ['Default', 'Recent', 'All addresses A–Z'])
  assert.deepEqual(groups.map((g) => g.addresses.map((a) => a.id)), [['d'], ['new', 'old'], ['a', 'z']])
})

test('Recent holds at most five; the rest go to A–Z', () => {
  const book = Array.from({ length: 8 }, (_, i) => at(`r${i}`, { company: `C${i}`, lastUsedAt: `2026-12-0${i + 1}T10:00:00Z` }))
  const groups = addressGroups(book)
  assert.equal(groups.find((g) => g.title === 'Recent')!.addresses.length, RECENT_COUNT)
  assert.equal(groups.find((g) => g.title === 'Recent')!.addresses[0]!.id, 'r7')
  assert.equal(groups.find((g) => g.title === 'All addresses A–Z')!.addresses.length, 3)
})

test('with a search, one group of matches in the same order, and none when nothing matches', () => {
  const book = [at('a', { company: 'Alpha', city: 'Dayton' }), at('d', { company: 'Delta', city: 'Dayton', isDefault: true }), at('b', { company: 'Beta', city: 'Akron' })]
  assert.deepEqual(addressGroups(book, 'dayton').map((g) => [g.title, g.addresses.map((a) => a.id)]), [['Matches', ['d', 'a']]])
  assert.deepEqual(addressGroups(book, 'toledo'), [])
})

test('the count says how many there are, or how many match', () => {
  assert.equal(countText(240, 240, ''), '240 saved addresses')
  assert.equal(countText(12, 240, 'bondi'), '12 of 240 addresses')
  assert.equal(countText(1, 1, ''), '1 saved address')
})

test('matches are marked where the search words are found, in any case', () => {
  assert.deepEqual(highlightParts('Gahanna Towing', 'tow'), [{ text: 'Gahanna ', match: false }, { text: 'Tow', match: true }, { text: 'ing', match: false }])
  assert.deepEqual(highlightParts('Hilliard', ''), [{ text: 'Hilliard', match: false }])
  assert.equal(highlightParts('Columbus, OH 43215', 'col 432').filter((p) => p.match).map((p) => p.text).join('|'), 'Col|432')
})

test('an address outside the store\'s countries says why it cannot be delivered to or billed', () => {
  assert.equal(cannotDeliver({ country: 'Canada' }, US), null)
  assert.equal(cannotDeliver({ country: 'Mexico' }, US), 'We don’t deliver to Mexico')
  assert.equal(cannotBill({ country: 'United States' }, US), null)
  assert.equal(cannotBill({ country: 'Mexico' }, US), 'We can’t bill an address in Mexico')
})

test('a new address needs who, street, city and ZIP, in a country the store delivers to', () => {
  const blank = { name: ' ', line1: '', city: '', region: '', postalCode: '', country: 'Mexico' }
  assert.deepEqual(Object.keys(addressErrors(blank, US)).sort(), ['city', 'country', 'line1', 'name', 'postalCode'])
  assert.deepEqual(addressErrors({ name: 'Ana', line1: '1 A St', city: 'Akron', region: 'OH', postalCode: '44308', country: 'United States' }, US), {})
})

test('a billing address needs who the invoice is for, in a country the store bills', () => {
  const blank = { name: '', line1: '', city: '', region: '', postalCode: '', country: 'Mexico' }
  const e = addressErrors(blank, US, 'billing')
  assert.equal(e.name, 'Enter who the invoice is for.')
  assert.equal(e.country, 'We can’t bill an address in Mexico. Choose another country.')
  assert.equal(addressErrors(blank, US).name, 'Enter who receives it.')
})

test('the account\'s one billing address keeps its id and is cleaned like any other', () => {
  const bill = asBilling({ name: ' Accounts payable ', company: ' ', line1: ' 1 A St ', city: 'Akron', region: 'OH', postalCode: '44308', country: 'United States' }, 'bill')
  assert.deepEqual(bill, { id: 'bill', name: 'Accounts payable', line1: '1 A St', city: 'Akron', region: 'OH', postalCode: '44308', country: 'United States' })
  assert.ok(isAddress(bill))
  assert.ok(!isAddress([bill]))
  assert.ok(!isAddress({ ...bill, postalCode: 44308 }))
})

test('a long list is drawn a page at a time, and can be drawn as far as one address', () => {
  const book = Array.from({ length: 100 }, (_, i) => at(String(i).padStart(3, '0'), i === 0 ? { isDefault: true } : {}))
  const groups = addressGroups(book)
  const first = firstOfGroups(groups, PAGE_SIZE)
  assert.deepEqual(first.map((g) => g.title), ['Default', 'All addresses A–Z'])
  assert.equal(first.reduce((n, g) => n + g.addresses.length, 0), PAGE_SIZE)
  assert.equal(firstOfGroups(groups, 1).length, 1)
  assert.equal(shownToReach(groups, '000'), PAGE_SIZE)
  assert.equal(shownToReach(groups, '070'), PAGE_SIZE * 3)
  assert.equal(shownToReach(groups, 'nowhere'), PAGE_SIZE)
  assert.ok(firstOfGroups(groups, shownToReach(groups, '070')).some((g) => g.addresses.some((a) => a.id === '070')))
})

test('adding puts the address first and used now; updating keeps default and last use; using moves it to Recent', () => {
  const book = [at('1', { isDefault: true, lastUsedAt: '2026-12-01T00:00:00Z' }), at('2')]
  const added = withAdded(book, { name: ' Ana ', company: ' ', line1: '9 Elm St', city: 'Akron', region: 'OH', postalCode: '44308', country: 'United States' }, 'n1', '2026-12-13T09:00:00Z')
  assert.equal(added.length, 3)
  assert.deepEqual(added[0], { id: 'n1', name: 'Ana', line1: '9 Elm St', city: 'Akron', region: 'OH', postalCode: '44308', country: 'United States', lastUsedAt: '2026-12-13T09:00:00Z' })
  const updated = withUpdated(added, '1', { name: 'Receiving', line1: '2 Oak St', city: 'Dayton', region: 'OH', postalCode: '45402', country: 'United States' })
  assert.equal(updated.find((a) => a.id === '1')!.isDefault, true)
  assert.equal(updated.find((a) => a.id === '1')!.lastUsedAt, '2026-12-01T00:00:00Z')
  assert.equal(updated.find((a) => a.id === '1')!.line1, '2 Oak St')
  const used = withUsed(updated, '2', '2026-12-13T10:00:00Z')
  assert.equal(addressGroups(used).find((g) => g.title === 'Recent')!.addresses[0]!.id, '2')
})

test('the first choice is the default it can use, else the most recent, else the first', () => {
  assert.equal(firstChoice([at('1'), at('2', { isDefault: true })])!.id, '2')
  assert.equal(firstChoice([at('1'), at('2', { lastUsedAt: '2026-12-01T00:00:00Z' })])!.id, '2')
  assert.equal(firstChoice([at('1', { isDefault: true, country: 'Mexico' }), at('2')], (a) => !cannotDeliver(a, US))!.id, '2')
  assert.equal(firstChoice([]), null)
})

test('what a browser kept is read only when it is a list of addresses', () => {
  assert.ok(isAddressList([at('1', { company: 'A', isDefault: true, lastUsedAt: '2026-12-01T00:00:00Z' })]))
  assert.ok(isAddressList([]))
  assert.ok(!isAddressList([{ id: 1 }]))
  assert.ok(!isAddressList({}))
  assert.ok(!isAddressList([{ ...at('1'), isDefault: 'yes' }]))
})

test('Torqline: Northside keeps 240 delivery addresses, its own shop the default, five used lately, three in Mexico', () => {
  const book = torqlineTradeAddressBook('2026-12-13')
  assert.equal(book.length, TORQLINE_TRADE_BOOK_SIZE)
  assert.equal(new Set(book.map((a) => a.id)).size, book.length, 'unique ids')
  assert.ok(isAddressList(book))
  assert.equal(pickerMode(book.length), 'search')
  assert.deepEqual(book.filter((a) => a.isDefault).map((a) => a.line1), ['4725 North High Street'])
  assert.equal(book.filter((a) => a.lastUsedAt).length, 6, 'the default and five others')
  assert.equal(book.filter((a) => a.country === 'Mexico').length, 3)
  assert.ok(book.every((a) => a.lastUsedAt === undefined || a.lastUsedAt < '2026-12-13'), 'used before today')
  assert.deepEqual(torqlineTradeAddressBook('2026-12-13'), book, 'the same on every load')
  // Every page of the picker is full, and a search finds a fleet's sites.
  assert.ok(book.length > PAGE_SIZE * 2)
  assert.ok(addressGroups(book, 'gahanna towing').flatMap((g) => g.addresses).length > 3)
})

test('Torqline: Northside has one billing address, its accounts team, which the store can bill', () => {
  const bill = torqlineTradeBillingAddress()
  const store = ['United States', 'Canada', 'Australia', 'New Zealand', 'United Kingdom']
  assert.equal(bill.name, 'Accounts payable')
  assert.equal(bill.company, 'Northside Tire & Brake Inc.')
  assert.equal(cannotBill(bill, store), null)
})

// ── Every other store's sample account (src/storefront/sampleAddressBooks.ts) ──

const STORE_COUNTRIES = ['United States', 'Canada', 'Australia', 'New Zealand', 'United Kingdom']
const tradeOwner: AddressBookOwner = {
  email: 'hannah.whitfield@example.com', kind: 'trade', name: 'Hannah Whitfield', company: 'Whitfield Wellness',
  home: { line1: '18 Pine Street', city: 'Portland', region: 'OR', postalCode: '97205', country: 'United States' },
}
const shopperOwner: AddressBookOwner = {
  email: 'alex.morgan@example.com', kind: 'shopper', name: 'Alex Morgan',
  home: { line1: '200 Market Street', city: 'San Francisco', region: 'CA', postalCode: '94105', country: 'United States' },
}

test('a sample trade buyer keeps 120 addresses, its own first, a few recent and two abroad', () => {
  const book = sampleAddressBook(tradeOwner, STORE_COUNTRIES, '2026-12-14')
  assert.equal(book.length, TRADE_BOOK_SIZE)
  assert.ok(isAddressList(book))
  assert.equal(new Set(book.map((a) => a.id)).size, book.length)
  assert.deepEqual(book.filter((a) => a.isDefault).map((a) => [a.company, a.line1]), [['Whitfield Wellness', '18 Pine Street']])
  assert.equal(pickerMode(book.length), 'search')
  assert.equal(book.filter((a) => a.lastUsedAt).length, 6)
  assert.deepEqual([...new Set(book.filter((a) => cannotDeliver(a, STORE_COUNTRIES)).map((a) => a.country))], ['Mexico'])
  assert.equal(book.filter((a) => cannotDeliver(a, STORE_COUNTRIES)).length, 2)
  assert.deepEqual(sampleAddressBook(tradeOwner, STORE_COUNTRIES, '2026-12-14'), book, 'the same on every load')
})

test('a sample shopper keeps 12: home first, then work, family and friends, one abroad', () => {
  const book = sampleAddressBook(shopperOwner, STORE_COUNTRIES, '2026-12-14')
  assert.equal(book.length, SHOPPER_BOOK_SIZE)
  assert.ok(SHOPPER_BOOK_SIZE >= SEARCH_FROM, 'enough for the search')
  assert.equal(book[0]!.name, 'Alex Morgan')
  assert.ok(book[0]!.isDefault)
  assert.equal(book[1]!.company, 'Work')
  assert.equal(book.filter((a) => cannotDeliver(a, STORE_COUNTRIES)).length, 1)
  assert.equal(firstChoice(book, (a) => !cannotDeliver(a, STORE_COUNTRIES))!.id, 'addr-1')
})

test('a store that delivers to Mexico gets its addresses abroad somewhere it doesn\'t', () => {
  const book = sampleAddressBook(tradeOwner, [...STORE_COUNTRIES, 'Mexico'], '2026-12-14')
  assert.deepEqual([...new Set(book.filter((a) => a.country !== 'United States').map((a) => a.country))], ['Japan'])
})

test('a store outside the US keeps the account\'s addresses in its own town', () => {
  const se: AddressBookOwner = { ...shopperOwner, home: { line1: 'Storgatan 12', city: 'Stockholm', region: '', postalCode: '111 51', country: 'Sweden' } }
  const book = sampleAddressBook(se, ['Sweden', 'Norway'], '2026-12-14')
  assert.ok(book.slice(0, -1).every((a) => a.city === 'Stockholm' && a.country === 'Sweden'))
})

test('billing: one address, a trade buyer\'s accounts team at its billing address, else its own; a shopper\'s home', () => {
  assert.deepEqual(sampleBillingAddress(tradeOwner), { id: 'bill', name: 'Accounts payable', company: 'Whitfield Wellness', ...tradeOwner.home })
  const billing = { line1: 'PO Box 77', city: 'Portland', region: 'OR', postalCode: '97207', country: 'United States' }
  assert.equal(sampleBillingAddress({ ...tradeOwner, billing }).line1, 'PO Box 77')
  assert.deepEqual(sampleBillingAddress(shopperOwner), { id: 'bill', name: 'Alex Morgan', ...shopperOwner.home })
  assert.ok(!cannotBill(sampleBillingAddress(tradeOwner), STORE_COUNTRIES))
})
