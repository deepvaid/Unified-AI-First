import { test } from 'node:test'
import assert from 'node:assert/strict'
import { passesFilters, productFieldValues, ruleFieldOptions, type RuleProduct } from '../../src/merchandising/ruleFields.ts'

const product = (patch: Partial<RuleProduct>): RuleProduct => ({ brand: '', color: '', size: '', category: '', tags: [], ...patch })

const clothing: RuleProduct[] = [
  product({ brand: 'Northfold', colors: ['Navy', 'Ecru'], sizes: ['S', 'M', 'L'], category: 'Tops', tags: ['Tops', 'Women'] }),
  product({ brand: 'Northfold', colors: ['Ecru'], sizes: ['M', 'L', 'XL'], category: 'Knitwear', tags: ['Knitwear', 'Women'], compareAt: 118 }),
]
const scooters: RuleProduct[] = [
  product({ brand: 'Voltra', color: 'Black', size: 'M', category: 'Electric Scooters', tags: ['new'] }),
  product({ brand: 'Halocap', color: 'White', size: 'S', category: 'Helmets', tags: [] }),
]

test('a store is offered the values of its own products, never another store’s', () => {
  const options = ruleFieldOptions(clothing)
  assert.deepEqual(options.Category, ['Tops', 'Knitwear'])
  assert.deepEqual(options.Brand, ['Northfold'])
  assert.deepEqual(ruleFieldOptions(scooters).Category, ['Electric Scooters', 'Helmets'])
})

test('colours and sizes are read from a product’s variants when it has them', () => {
  const options = ruleFieldOptions(clothing)
  assert.deepEqual(options.Color, ['Navy', 'Ecru'])
  assert.deepEqual(options.Size, ['S', 'M', 'L', 'XL'])
  assert.deepEqual(ruleFieldOptions(scooters).Color, ['Black', 'White'])
})

test('a field no product has a value for is not offered, and no products means no fields', () => {
  const bare = ruleFieldOptions([product({ brand: 'A', category: 'B' })])
  assert.deepEqual(Object.keys(bare), ['Brand', 'Category', 'Discounted'])
  assert.deepEqual(ruleFieldOptions([]), {})
})

test('a condition is compared with the same values the picker offers', () => {
  assert.deepEqual(productFieldValues(clothing[0]!, 'Color'), ['Navy', 'Ecru'])
  assert.deepEqual(productFieldValues(scooters[0]!, 'Color'), ['Black'])
  assert.deepEqual(productFieldValues(clothing[1]!, 'Discounted'), ['Yes'])
  assert.deepEqual(productFieldValues(clothing[0]!, 'Discounted'), ['No'])
  assert.deepEqual(productFieldValues(clothing[0]!, 'Material'), [])
})

test('a filter keeps what it includes and leaves out what it excludes; one with no values yet does nothing', () => {
  const [top, knit] = clothing as [RuleProduct, RuleProduct]
  assert.equal(passesFilters(top, []), true)
  assert.equal(passesFilters(top, [{ action: 'include', field: 'Category', values: ['Tops'] }]), true)
  assert.equal(passesFilters(knit, [{ action: 'include', field: 'Category', values: ['Tops'] }]), false)
  assert.equal(passesFilters(knit, [{ action: 'exclude', field: 'Tags', values: ['Knitwear'] }]), false)
  assert.equal(passesFilters(top, [{ action: 'exclude', field: 'Tags', values: ['Knitwear'] }]), true)
  for (const action of ['include', 'exclude']) assert.equal(passesFilters(top, [{ action, field: 'Tags', values: [] }]), true, action)
})
