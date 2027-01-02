// Who a price list is for (src/b2b/whoFor.ts), and the price list a shopper buys by (priceListFor in src/b2b/pricing.ts):
// a contact list and customers by name together, nobody chosen, pasted emails, and what a lower plan leaves.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { KeptAudience, WhoFor } from '../../src/b2b/whoFor.ts'
import {
  addCustomers, areCustomers, asCustomer, blankWhoFor, canChooseCustomers, companyKeys, findCustomers, isChosen, isForEveryone, keptAudience, readEmails, removeCustomers, waitingOnPlan, whoForOf, whoForProblem, whoForText,
} from '../../src/b2b/whoFor.ts'
import type { TradePriceList } from '../../src/b2b/pricing.ts'
import { linePriceList, planPriceOf, priceListFor, priceListsFor, termsOf, tradeDiscountFor } from '../../src/b2b/pricing.ts'
import { priceAt } from '../../src/b2b/quantity.ts'
import { contactFacts } from '../../src/business/contacts.ts'

const PEOPLE = contactFacts().slice(0, 4000)
const person = (id: number) => asCustomer(PEOPLE[id - 1]!)
const [olivia, michael, evelyn] = [person(6), person(39), person(174)]
const kept = (changes: Partial<KeptAudience> = {}): KeptAudience => ({ audienceAttribute: 'Contact Lists', audienceOperator: 'Equal', audienceValue: '', ...changes })
const who = (changes: Partial<WhoFor> = {}): WhoFor => ({ ...blankWhoFor(), ...changes })

test('leaving it empty is a question, never everyone', () => {
  assert.match(whoForProblem(blankWhoFor()), /pick “Everyone”/)
  assert.match(whoForProblem(who({ value: '  ' })), /Choose a contact list/)
  assert.equal(whoForProblem(who({ everyone: true })), '')
  assert.equal(whoForProblem(who({ value: 'VIP' })), '')
  assert.equal(whoForProblem(who({ customers: [olivia] })), '')
})

test('a contact list and customers by name are kept together, and read back the same', () => {
  const both = who({ value: 'Business accounts', customers: [olivia, michael] })
  const saved = keptAudience(both)
  assert.deepEqual([saved.audienceValue, saved.customers.length], ['Business accounts', 2])
  assert.deepEqual(whoForOf(saved), both)
  assert.equal(isForEveryone(saved), false)
  assert.equal(isForEveryone(kept()), true, 'a list from before customers could be named')
  assert.equal(whoForOf(kept()).everyone, true)
})

test('everyone leaves nobody named behind', () => {
  const saved = keptAudience(who({ everyone: true, value: 'VIP', customers: [olivia] }))
  assert.deepEqual([saved.audienceValue, saved.customers], ['', []])
})

test('somebody on the list already stays once, and the newest come first', () => {
  const list = addCustomers([olivia], [michael, { ...olivia, email: olivia.email.toUpperCase() }, michael])
  assert.deepEqual(list.map(({ name }) => name), ['Michael Roberts', 'Olivia Brown'])
  assert.deepEqual(removeCustomers(list, [michael.email.toUpperCase()]), [olivia])
  assert.equal(isChosen(list, null), false)
})

test('customers are found by any part of a name, email or company; with nothing typed, the best buyers', () => {
  const post = findCustomers(PEOPLE, 'pedal post')
  assert.ok(post.total > 10)
  assert.ok(post.found.every(({ company }) => company === 'Pedal Post Delivery'))
  assert.equal(findCustomers(PEOPLE, 'foster pedal').found[0]!.email, evelyn.email)
  const first = findCustomers(PEOPLE, '', 20)
  assert.equal(first.found.length, 20)
  assert.ok(first.total > 20)
  assert.deepEqual(findCustomers(PEOPLE, 'nobody at all'), { found: [], total: 0 })
})

test('pasted emails say who was added, who was on the list, and who is no customer', () => {
  const result = readEmails(`${michael.email.toUpperCase()}; ${olivia.email}\nEvelyn Foster <${evelyn.email}>, ghost@example.com ghost@example.com not-an-email`, PEOPLE, [olivia])
  assert.deepEqual(result.added.map(({ name }) => name), ['Michael Roberts', 'Evelyn Foster'])
  assert.deepEqual([result.already, result.unknown], [[olivia.email], ['ghost@example.com']])
  assert.deepEqual(readEmails('  ', PEOPLE, []), { added: [], already: [], unknown: [] })
})

test('Professional and Enterprise choose customers by name; the others do not', () => {
  assert.deepEqual((['trial', 'build', 'essential', 'professional', 'enterprise'] as const).map(canChooseCustomers), [false, false, false, true, true])
})

test('on a lower plan the customers wait, and a list with only customers is for no one', () => {
  const [both, only] = [kept({ audienceValue: 'VIP', customers: [olivia] }), kept({ customers: [olivia] })]
  assert.deepEqual([waitingOnPlan(both, false), waitingOnPlan(only, false), waitingOnPlan(only, true), waitingOnPlan(kept(), false)], ['customers', 'all', 'no', 'no'])
  assert.equal(isForEveryone(only), false, 'never everyone’s by losing a plan')
})

test('who it is for reads as one line', () => {
  assert.equal(whoForText(kept()), 'Everyone, guests too')
  assert.equal(whoForText(kept({ audienceValue: 'Business accounts' })), 'Contact list Business accounts')
  assert.equal(whoForText(kept({ customers: [olivia] })), 'Olivia Brown')
  assert.equal(whoForText(kept({ audienceValue: 'VIP', audienceAttribute: 'Customer Group', customers: [olivia, michael] })), 'Group VIP, or 2 customers')
  assert.equal(whoForText(kept({ audienceValue: 'VIP', audienceOperator: 'Not Equal', audienceAttribute: 'Contact Tags' })), 'Anyone without the tag VIP')
})

test('what the browser kept is checked', () => {
  assert.equal(areCustomers(JSON.parse(JSON.stringify([olivia, { ...michael, company: undefined }]))), true)
  for (const bad of [null, [{ id: 'x', name: 'A', email: 'a@b.c' }], [{ id: 1, name: 'A' }]]) assert.equal(areCustomers(bad), false)
})

/* ── The price ── */

const STORE = { id: 'torqline-demo', name: 'Torqline' }
const NOW = '2027-01-02T10:00'
const list = (title: string, changes: Partial<TradePriceList> = {}) => ({
  title, salesChannel: STORE.name, channelId: STORE.id, ...kept(), startDate: '', endDate: '', adjustment: 'Decrease', percentage: 20, status: 'Active', ...changes,
})
const wholesale = list('Wholesale', { audienceAttribute: 'Customer Group', audienceValue: 'Wholesale', percentage: 25 })
const contract = list('Contract', { customers: [olivia], percentage: 30 })

test('whoever fits either one gets the price: the group, or the customer', () => {
  const both = list('Both', { audienceAttribute: 'Customer Group', audienceValue: 'Wholesale', customers: [olivia] })
  assert.equal(priceListFor([both], STORE, { group: 'Wholesale', email: 'someone@example.com' }, NOW)!.forCustomer, false)
  assert.equal(priceListFor([both], STORE, { email: olivia.email.toUpperCase() }, NOW)!.forCustomer, true)
  assert.equal(priceListFor([both], STORE, { email: michael.email }, NOW), null)
})

test('a guest never gets a price that names people', () => {
  assert.equal(priceListFor([contract, wholesale], STORE, {}, NOW), null)
  assert.equal(priceListFor([contract], STORE, { email: '' }, NOW), null)
})

test('the lowest price wins; at the same price, the list that names the customer, then the first', () => {
  const shopper = { group: 'Wholesale', email: olivia.email }
  assert.equal(priceListFor([wholesale, contract], STORE, shopper, NOW)!.list.title, 'Contract')
  assert.equal(priceListFor([wholesale, { ...contract, percentage: 10 }], STORE, shopper, NOW)!.list.title, 'Wholesale', 'a contract does not make it dearer')
  assert.equal(priceListFor([wholesale, { ...contract, percentage: 25 }], STORE, shopper, NOW)!.list.title, 'Contract')
  assert.equal(priceListFor([contract, { ...contract, title: 'Second' }], STORE, shopper, NOW)!.list.title, 'Contract')
})

test('without the plan, the customer’s own price stops and the group’s goes on', () => {
  const shopper = { group: 'Wholesale', email: olivia.email }
  assert.equal(priceListFor([wholesale, contract], STORE, shopper, NOW, false)!.list.title, 'Wholesale')
  assert.equal(priceListFor([contract], STORE, { email: olivia.email }, NOW, false), null)
})

test('a draft, another store, and a list outside its dates give nothing', () => {
  for (const changes of [{ status: 'Draft' }, { channelId: 'lumos-demo' }, { startDate: '2027-02-01' }, { endDate: '2027-01-01' }, { adjustment: 'Increase' }]) {
    assert.equal(priceListFor([{ ...contract, ...changes }], STORE, { email: olivia.email }, NOW), null, JSON.stringify(changes))
  }
  assert.equal(tradeDiscountFor([contract, wholesale], STORE, 'Wholesale', NOW), 25, 'a group’s discount is not a customer’s')
})

/** What one product costs a shopper when `qty` are bought. */
function lineNow(lists: (TradePriceList & { title: string })[], shopper: { group?: string; email?: string }, usual: string, qty = 1) {
  const terms = termsOf(priceListsFor(lists, STORE, shopper, NOW), usual, 'USD', 7)
  return terms && priceAt(terms, qty)
}

test('a price list for everyone is a guest’s too, and nobody’s own discount', () => {
  const sale = list('Sale', { percentage: 10 })
  assert.equal(lineNow([sale], {}, '10.00')!.price, '9.00')
  assert.equal(tradeDiscountFor([sale], STORE, 'Wholesale', NOW), 0)
  assert.equal(priceListFor([sale], STORE, { email: olivia.email }, NOW), null)
  assert.equal(lineNow([sale, contract], { email: olivia.email }, '10.00')!.offer.title, 'Contract')
})

test('a list with no percentage counts only for the products it has prices for', () => {
  const items = [{ productId: 7, steps: [{ from: 12, price: '8.00' }], min: 1, pack: 1 }]
  const volume = list('Volume', { percentage: 0, items })
  assert.deepEqual([lineNow([volume], {}, '10.00', 1)!.price, lineNow([volume], {}, '10.00', 12)!.price], ['10.00', '8.00'])
  assert.equal(termsOf(priceListsFor([volume], STORE, {}, NOW), '10.00', 'USD', 8), null)
  assert.deepEqual(linePriceList(lineNow([volume], {}, '10.00', 12)!, '10.00'), { title: 'Volume', pct: 20, usualPrice: '10.00', from: 12 })
})

test('a line’s price is known by its list, and by its plan’s discount after it', () => {
  const now = lineNow([{ ...contract, percentage: 20 }], { email: olivia.email }, '39.99')!
  assert.equal(now.price, '31.99')
  assert.equal(planPriceOf(now.price, 'USD', { discountPct: 10, unitsPerDelivery: 3 }), '86.37')
  assert.notEqual(planPriceOf('39.99', 'USD', { discountPct: 10, unitsPerDelivery: 3 }), '86.37', 'one added before they signed in')
})

test('an order line keeps the price list as it was', () => {
  const line = linePriceList(lineNow([contract], { email: olivia.email }, '64.99')!, '64.99')
  contract.title = 'Renamed'
  assert.deepEqual(line, { title: 'Contract', pct: 30, usualPrice: '64.99', forCustomer: true })
  assert.deepEqual(linePriceList(lineNow([wholesale], { group: 'Wholesale' }, '10.00')!, '10.00'), { title: 'Wholesale', pct: 25, usualPrice: '10.00' })
})

test('a price agreed with a company stays with it, at every location, whoever buys', () => {
  const agreed = list('Northside prices', { companies: [{ id: 'co-1', name: 'Northside' }], percentage: 30 })
  const shopper = (id: string, parentId?: string) => ({ email: 'olivia.brown@example.com', group: 'Wholesale', companies: companyKeys({ id, parentId }) })
  const by = (who: ReturnType<typeof shopper>) => priceListFor([agreed], STORE, who, NOW)?.pct ?? 0
  assert.equal(by(shopper('co-1')), 30)
  assert.equal(by(shopper('co-1-43017', 'co-1')), 30)
  assert.equal(by(shopper('co-2')), 0)
  assert.equal(isForEveryone(agreed), false)
  assert.equal(whoForText(kept({ companies: agreed.companies, customers: [olivia] })), 'Northside, or Olivia Brown')
  assert.equal(whoForProblem(who({ companies: agreed.companies! })), '')
  // A lower plan takes away customers by name, not companies.
  assert.equal(waitingOnPlan(kept({ companies: agreed.companies, customers: [olivia] }), false), 'customers')
})
