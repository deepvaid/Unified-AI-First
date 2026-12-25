import { test } from 'node:test'
import assert from 'node:assert/strict'
import { changeText, movedTo, pinIssueOf, replacementFor, withVersion, type PinVersion } from '../../src/merchandising/pinHealth.ts'

const sellable = { sellable: true }

test('a pin works, or says the first reason it does not', () => {
  assert.equal(pinIssueOf({ product: sellable, inSearch: true, belongs: true }), null)
  assert.equal(pinIssueOf({ inSearch: false, belongs: false }), 'deleted')
  assert.equal(pinIssueOf({ product: { sellable: false }, inSearch: false, belongs: true }), 'not_in_search')
  assert.equal(pinIssueOf({ product: { sellable: false }, inSearch: true, belongs: false }), 'sold_out')
  assert.equal(pinIssueOf({ product: sellable, inSearch: true, belongs: false }), 'left')
})

test('a pin the merchant blacklisted says so, unless the store no longer has it', () => {
  assert.equal(pinIssueOf({ product: sellable, inSearch: true, blacklisted: true, belongs: true }), 'blacklisted')
  assert.equal(pinIssueOf({ inSearch: false, blacklisted: true, belongs: true }), 'deleted')
})

test('moving a pin by its card leaves one that is not on screen where it is', () => {
  // "gone" has no card: the merchant sees a, b, c.
  const pinned = ['a', 'gone', 'b', 'c']
  assert.deepEqual(movedTo(pinned, 'b', 'a'), ['b', 'a', 'gone', 'c'])
  assert.deepEqual(movedTo(pinned, 'a', 'c'), ['gone', 'b', 'c', 'a'])
  assert.deepEqual(movedTo(pinned, 'c', 'b'), ['a', 'gone', 'c', 'b'])
  assert.deepEqual(movedTo(pinned, 'a', 'a'), pinned)
})

test('the replacement is the most popular product that is not pinned yet', () => {
  const shop = [{ id: 'a', popularity: 90 }, { id: 'b', popularity: 40 }, { id: 'c', popularity: 70 }]
  assert.equal(replacementFor(shop, ['a'])!.id, 'c')
  assert.equal(replacementFor(shop, ['a', 'b', 'c']), undefined)
})

test('history: the first save keeps what was there, ten are kept, and each says what it changed', () => {
  const version = (...ids: string[]): PinVersion => ({ at: 'now', by: 'Sam', pinnedProductIds: ids })
  const before: PinVersion = { at: 'May 16, 2026', pinnedProductIds: ['a', 'b'] }
  let history = withVersion(undefined, before, version('a', 'c'))
  assert.deepEqual(history.map((v) => v.pinnedProductIds), [['a', 'c'], ['a', 'b']])
  assert.equal(changeText(history[0]!, history[1]), '1 added, 1 removed')
  assert.equal(changeText(history[1]!), '2 pinned')
  assert.equal(changeText(version('b', 'a'), version('a', 'b')), 'New order')
  for (let i = 0; i < 12; i += 1) history = withVersion(history, before, version(`p${i}`))
  assert.equal(history.length, 10)
  assert.deepEqual(withVersion(undefined, { at: '', pinnedProductIds: [] }, version('a')).length, 1)
})
