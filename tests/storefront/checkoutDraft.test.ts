// What a checkout keeps for a refresh (src/storefront/checkoutDraft.ts).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkoutDraftSlot, isCheckoutDraft } from '../../src/storefront/checkoutDraft.ts'
import type { CheckoutDraft } from '../../src/storefront/checkoutDraft.ts'

const nora: CheckoutDraft = {
  who: '',
  contact: { email: 'nora.quinn@example.com', confirm: 'nora.quinn@example.com', news: true },
  address: { firstName: 'Nora', lastName: 'Quinn', company: '', address1: '9 Elm St', city: 'Boise', region: 'ID', postcode: '83702', country: 'United States' },
  delivery: 'standard', signature: false, instructions: 'Gate code 4411', poNumber: '',
  shipTo: null, billTo: null,
}

function memory() {
  const kept = new Map<string, string>()
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  }
}

test('what the shopper typed comes back, on that store only, until the order is placed', () => {
  const tab = memory()
  const slot = checkoutDraftSlot('northfold-demo', tab)
  assert.equal(slot.load(), null)
  slot.save(nora)
  assert.deepEqual(checkoutDraftSlot('northfold-demo', tab).load(), nora)
  assert.equal(checkoutDraftSlot('lumos-demo', tab).load(), null)
  slot.clear()
  assert.equal(slot.load(), null)
})

test('a draft edited by hand, or from another shape, is not read', () => {
  const home = { id: 'a1', name: 'Maria Lopez', line1: '1 A St', city: 'Minneapolis', region: 'MN', postalCode: '55401', country: 'United States' }
  assert.ok(isCheckoutDraft({ ...nora, shipTo: home, billTo: home }))
  assert.ok(!isCheckoutDraft({ ...nora, shipTo: { id: 'a1' } }))
  assert.ok(!isCheckoutDraft({ ...nora, delivery: 'drone' }))
  assert.ok(!isCheckoutDraft({ ...nora, address: { ...nora.address, city: 7 } }))
  assert.ok(!isCheckoutDraft({ ...nora, contact: undefined }))
  assert.ok(!isCheckoutDraft(null) && !isCheckoutDraft([]) && !isCheckoutDraft('{}'))
})

test('storage that is blocked or holds something else loses nothing but the draft', () => {
  assert.equal(checkoutDraftSlot('x', undefined).load(), null)
  assert.equal(checkoutDraftSlot('x', undefined).save(nora), false)
  const blocked = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('full') }, removeItem: () => { throw new Error('blocked') } }
  assert.equal(checkoutDraftSlot('x', blocked).load(), null)
  assert.equal(checkoutDraftSlot('x', blocked).save(nora), false)
  checkoutDraftSlot('x', blocked).clear()
  const broken = memory()
  broken.setItem('mp.storefront.checkout.v1:x', '{not json')
  assert.equal(checkoutDraftSlot('x', broken).load(), null)
})
