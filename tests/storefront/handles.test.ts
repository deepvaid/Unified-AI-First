import { test } from 'node:test'
import assert from 'node:assert/strict'
import { handleTakenBy, ownHandle, productByHandle, productHandle } from '../../src/storefront/handles.ts'

const tee = { id: 3001, name: 'Organic Cotton Tee' }
const shirt = { id: 3002, name: 'Linen Shirt' }

test('a product without a handle of its own is at its name and id, as the seeded ones are', () => {
  assert.equal(productHandle(tee), 'organic-cotton-tee-3001')
  assert.equal(productHandle({ ...tee, handle: 'best-cotton-tee' }), 'best-cotton-tee')
})

test('what is typed becomes the handle; empty, or the address it has anyway, keeps none', () => {
  assert.equal(ownHandle('best-cotton-tee', tee), 'best-cotton-tee')
  assert.equal(ownHandle(' Best Cotton Tee! ', tee), 'best-cotton-tee')
  assert.equal(ownHandle('organic-cotton-tee', tee), 'organic-cotton-tee')
  assert.equal(ownHandle('', tee), '')
  assert.equal(ownHandle('organic-cotton-tee-3001', tee), '')
  // An address with another name in front of the id is one typed on purpose.
  assert.equal(ownHandle('organic-cotton-tee-3001', { ...tee, name: 'Everyday Tee' }), 'organic-cotton-tee-3001')
})

test('a link opens the product at that handle, one that had it before, or the one with its id', () => {
  const products = [{ ...tee, handle: 'best-tee', earlierHandles: ['best-cotton-tee'] }, shirt]
  const at = (handle: string) => productByHandle(products, handle)?.id
  assert.equal(at('best-tee'), 3001)
  assert.equal(at('best-cotton-tee'), 3001)
  assert.equal(at('organic-cotton-tee-3001'), 3001)
  assert.equal(at('linen-shirt-3002'), 3002)
  assert.equal(at('an-older-name-3002'), 3002)
  assert.equal(at('linen-shirt'), undefined)
  // A handle in use wins over one another product had, and over an id at the end.
  assert.equal(productByHandle([...products, { id: 3003, name: 'New', handle: 'best-cotton-tee' }], 'best-cotton-tee')?.id, 3003)
  assert.equal(productByHandle([{ ...shirt }, { ...tee, handle: 'tee-3002' }], 'tee-3002')?.id, 3001)
})

test('two products cannot share a handle', () => {
  const products = [{ ...tee, handle: 'best-tee' }, shirt]
  assert.equal(handleTakenBy(products, { id: 3002, name: shirt.name, handle: 'best-tee' })?.name, 'Organic Cotton Tee')
  assert.equal(handleTakenBy(products, { id: 3001, name: tee.name, handle: 'linen-shirt-3002' })?.id, 3002)
  assert.equal(handleTakenBy(products, products[0]!), undefined)
  assert.equal(handleTakenBy(products, { id: 9, name: 'Linen Shirt' }), undefined)
})
