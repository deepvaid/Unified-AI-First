import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldsToFill } from '../../src/davinci/draftFields.ts'

const SIZE = (values: string[]) => [{ name: 'Size', values }]
const shoe = { title: 'Trail Shoe', description: 'A trail shoe.', price: '129.00', brand: 'Northlane', options: SIZE(['12', '13']) }

test('the first draft fills everything it has', () => {
  assert.deepEqual(fieldsToFill(shoe, null, {}), { set: shoe, clear: [] })
})

test('another product starts clean: what its draft leaves blank is not the last product’s', () => {
  const mug = { title: 'Aurora Mug', description: 'A mug.' }
  const { set, clear } = fieldsToFill(mug, shoe, shoe)
  assert.deepEqual(set, mug)
  assert.deepEqual([...clear].sort(), ['brand', 'options', 'price'])
})

test('a change to the same product keeps what the merchant changed by hand', () => {
  const form = { ...shoe, title: 'Ridge Runner', options: SIZE(['12']) }
  const playful = { ...shoe, description: 'Say hello to trail shoes.' }
  assert.deepEqual(fieldsToFill(playful, shoe, form), {
    set: { description: playful.description, price: shoe.price, brand: shoe.brand },
    clear: [],
  })
  // …unless the change is about that very field.
  const longer = { ...shoe, options: SIZE(['12', '13', '14']) }
  assert.deepEqual(fieldsToFill(longer, shoe, form).set.options, longer.options)
})

test('a change that renames the product is still the same product', () => {
  const form = { ...shoe, price: '99.00', brand: 'Fernhill' }
  const womens = { ...shoe, title: "Women's Trail Shoe" }
  const { set, clear } = fieldsToFill(womens, shoe, form, true)
  assert.equal(set.title, womens.title)
  assert.deepEqual([set.price, set.brand, clear], [undefined, undefined, []])
})

test('a price taken out of the draft leaves the form, but not a price the merchant typed', () => {
  const { price: _price, ...free } = shoe
  assert.deepEqual(fieldsToFill(free, shoe, shoe).clear, ['price'])
  assert.deepEqual(fieldsToFill(free, shoe, { ...shoe, price: '99.00' }).clear, [])
})
