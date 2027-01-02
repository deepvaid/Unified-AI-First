// Which products a company sees (src/b2b/productAccess.ts).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { accessProblems, isAccessRules, visibleTo } from '../../src/b2b/productAccess.ts'
import type { AccessRule } from '../../src/b2b/productAccess.ts'

const PRODUCTS = [{ id: 1, collections: ['Brakes'] }, { id: 2, collections: ['Brakes', 'Deals'] }, { id: 3, collections: ['Filters'] }, { id: 4, collections: ['Dealer range'] }]
const rule = (changes: Partial<AccessRule>): AccessRule => ({ id: 1, title: 'Dealers', mode: 'private', productIds: [], collections: [], status: 'Active', audienceAttribute: 'Customer Group', audienceOperator: 'Equal', audienceValue: 'Wholesale', customers: [], ...changes })
const sees = (rules: AccessRule[], shopper = {}, byCustomer = true) => visibleTo(PRODUCTS, rules, shopper, byCustomer).map(({ id }) => id)
const DEALER = { group: 'Wholesale', email: 'nina@example.com' }

test('products kept for dealers: only they see them, by product or by collection', () => {
  const rules = [rule({ productIds: [3], collections: ['Dealer range'] })]
  assert.deepEqual([sees(rules), sees(rules, { group: 'VIP' }), sees(rules, DEALER)], [[1, 2], [1, 2], [1, 2, 3, 4]])
  assert.deepEqual(sees([rule({ productIds: [3], status: 'Draft' })]), [1, 2, 3, 4], 'a draft hides nothing')
  assert.deepEqual(sees([]), [1, 2, 3, 4])
})

test('a company shown only some products sees nothing else, and what is kept for it as well', () => {
  const only = rule({ id: 2, mode: 'only', collections: ['Brakes'], audienceValue: '', customers: [{ id: 9, name: 'Nina', email: 'NINA@example.com' }] })
  assert.deepEqual([sees([only], DEALER), sees([only]), sees([only, rule({ productIds: [4] })], DEALER)], [[1, 2], [1, 2, 3, 4], [1, 2, 4]])
  assert.deepEqual(sees([only], DEALER, false), [1, 2, 3, 4], 'customers by name wait for a plan that has them')
})

test('two companies with products of their own do not see each other’s', () => {
  const rules = [rule({ productIds: [3] }), rule({ id: 2, productIds: [4], audienceValue: 'VIP' })]
  assert.deepEqual([sees(rules, DEALER), sees(rules, { group: 'VIP' }), sees(rules)], [[1, 2, 3], [1, 2, 4], [1, 2]])
})

test('what is missing is said, and what the browser kept is checked', () => {
  assert.deepEqual(Object.keys(accessProblems(rule({ title: ' ' }), 'Choose somebody.')), ['title', 'products', 'who'])
  assert.deepEqual(accessProblems(rule({ productIds: [1] }), ''), {})
  assert.deepEqual([isAccessRules([rule({})]), isAccessRules([{ id: 1 }]), isAccessRules(null)], [true, false, false])
})
