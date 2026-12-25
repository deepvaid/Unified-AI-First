import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CATALOGUE } from '../../src/business/catalogue.ts'
import { conditionsLine, productsMatching } from '../../src/commerce/collectionRules.ts'

const products = CATALOGUE.map((item) => ({ name: item.name, category: item.category, vendor: item.vendor, productType: 'Physical', price: item.price.toFixed(2) }))
const names = (rules: Parameters<typeof productsMatching>[1], mode: 'all' | 'any' = 'all') => productsMatching(products, rules, mode).map((p) => p.name)

test('a category condition finds the products of that category, whatever the case', () => {
  assert.equal(names([{ field: 'Category', operator: 'Contains', value: 'Electric Scooters' }]).length, 6)
  assert.equal(names([{ field: 'Category', operator: 'Contains', value: ' helmets ' }]).length, 5)
})

test('all conditions narrow, any condition widens', () => {
  const kids = { field: 'Title', operator: 'Contains', value: 'Kids' }
  const helmets = { field: 'Category', operator: 'Contains', value: 'Helmets' }
  assert.deepEqual(names([kids, helmets]), ['Halocap Kids Helmet - Sky Blue'])
  assert.equal(names([kids, helmets], 'any').length, 6)
})

test('starts with, ends with and does not contain', () => {
  assert.ok(names([{ field: 'Title', operator: 'Starts with', value: 'Northlane' }]).every((name) => name.startsWith('Northlane')))
  assert.ok(names([{ field: 'Title', operator: 'Ends with', value: 'lock' }]).every((name) => name.endsWith('Lock')))
  assert.equal(names([{ field: 'Brand', operator: 'Does not contain', value: 'Boltline' }]).length, CATALOGUE.filter((item) => item.vendor !== 'Boltline').length)
})

test('a price is compared as a number', () => {
  assert.deepEqual(names([{ field: 'Price', operator: 'Greater than', value: '2000' }]), ['Northlane Cargo Long-Tail E-Bike'])
  assert.deepEqual(names([{ field: 'Price', operator: 'Equals', value: '25' }]), ['Village Puncture Repair'])
})

test('a condition without a value is left out, and none with a value matches nothing', () => {
  const blank = { field: 'Title', operator: 'Contains', value: '  ' }
  assert.deepEqual(names([blank]), [])
  assert.equal(names([blank, { field: 'Category', operator: 'Contains', value: 'E-Bikes' }]).length, 4)
})

test('the conditions read as one line', () => {
  const rule = (field: string, value: string, operator = 'Contains') => ({ field, operator, value })
  assert.equal(conditionsLine([rule('Category', 'Helmets')], 'all'), 'Category contains “Helmets”')
  assert.equal(conditionsLine([rule('Category', 'Scooters'), rule('Title', 'Folding')], 'all'), 'Category contains “Scooters” and title contains “Folding”')
  assert.equal(conditionsLine([rule('Title', 'Tyre'), rule('Title', 'Tube')], 'any'), 'Title contains “Tyre” or “Tube”')
  assert.equal(conditionsLine([rule('Title', 'Kids', 'Does not contain'), rule('Title', 'Set', 'Does not contain')], 'all'), 'Title does not contain “Kids” and title does not contain “Set”')
  assert.equal(conditionsLine([rule('Price', '0', 'Greater than')], 'all'), 'Price greater than 0')
  assert.equal(conditionsLine([rule('Title', 'Bag'), rule('Title', 'Pannier'), rule('Brand', 'Village'), rule('Tags', 'new')], 'any'), 'Title contains “Bag” or “Pannier” or 2 more')
  assert.equal(conditionsLine([rule('Title', '  ')], 'all'), '')
})
