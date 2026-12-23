import assert from 'node:assert/strict'
import { test } from 'node:test'
import { orderAddressProblems } from '../../src/commerce/orderEdits.ts'

const ADDRESS = { name: 'Ava Brown', line1: '9 Pine Street', city: 'Austin', region: 'TX', postalCode: '78701', country: 'United States' }

test('an order’s address needs what a checkout asks for, and a name and country', () => {
  assert.deepEqual(orderAddressProblems(ADDRESS), {})
  assert.deepEqual(Object.keys(orderAddressProblems({ name: ' ', line1: '', city: '', region: '', postalCode: '', country: '' })).sort(), ['city', 'country', 'line1', 'name', 'postalCode'])
  assert.deepEqual(orderAddressProblems({ ...ADDRESS, region: '', postalCode: '114 51', city: 'Stockholm', country: 'Sweden' }), {})
  assert.deepEqual(Object.keys(orderAddressProblems({ ...ADDRESS, region: '' })), ['region'])
})
