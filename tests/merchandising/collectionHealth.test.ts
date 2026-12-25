import { test } from 'node:test'
import assert from 'node:assert/strict'
import { collectionIssues, issueText, type CheckedCollection } from '../../src/merchandising/collectionHealth.ts'

const collection = (over: Partial<CheckedCollection> = {}): CheckedCollection => ({ status: 'active', filterType: 'synced', pageUrl: 'collections/sale', held: ['a', 'b'], shown: ['a', 'b'], ...over })
const kinds = (over: Partial<CheckedCollection>) => collectionIssues(collection(over)).map(({ kind }) => kind)

test('a collection that shows what the store has needs nothing', () => {
  assert.deepEqual(kinds({}), [])
  assert.deepEqual(kinds({ onPlatform: { products: ['b', 'a'], pageUrl: 'collections/sale' } }), [])
})

test('what differs is said product by product', () => {
  assert.deepEqual(collectionIssues(collection({ onPlatform: { products: ['b', 'c'] } })), [{ kind: 'differs', add: ['c'], remove: ['a'] }])
  assert.equal(issueText({ kind: 'differs', add: ['c'], remove: [] }, 'Shopify').short, 'Differs from Shopify: 1 product to add')
})

test('a new address, a condition that does not sync, products missing from search and an empty page', () => {
  assert.deepEqual(kinds({ onPlatform: { pageUrl: 'collections/winter-sale' } }), ['moved'])
  assert.deepEqual(kinds({ onPlatform: { unsupported: 'metafield conditions' } }), ['unsupported'])
  assert.deepEqual(kinds({ shown: ['a'] }), ['not_in_search'])
  assert.deepEqual(kinds({ held: [], shown: [] }), ['empty'])
  // One reason is enough: a page that is empty because its products are missing says that.
  assert.deepEqual(kinds({ shown: [] }), ['not_in_search'])
})

test('one that is turned off is left alone, and one looked after here no longer follows the store', () => {
  assert.deepEqual(kinds({ status: 'inactive', held: [], shown: [] }), [])
  assert.deepEqual(kinds({ filterType: 'manual', onPlatform: { unsupported: 'metafield conditions', products: ['z'], pageUrl: 'x' } }), [])
})
