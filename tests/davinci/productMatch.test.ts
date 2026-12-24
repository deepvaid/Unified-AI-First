import { test } from 'node:test'
import assert from 'node:assert/strict'
import { displayName, matchProductName, productAsked } from '../../src/davinci/productMatch.ts'
import { CATALOGUE as SHOP } from '../../src/business/catalogue.ts'

const CATALOGUE = [
  'Nike Air Max 270 - Black/White',
  'Sony WH-1000XM5 Headphones',
  'Sony Alpha a7 IV Camera',
  'Hydro Flask 32oz Wide Mouth',
  'Kindle Paperwhite 16GB',
  'YETI Rambler 20oz Tumbler',
  'Dyson V15 Detect Vacuum',
]

test('a request names a catalogue product by its spoken name, not its variant suffix', () => {
  const table: Array<[string, string | null]> = [
    ['Write a product description for the Nike Air Max 270', 'Nike Air Max 270 - Black/White'],
    ['Draft a description for my Hydro Flask', 'Hydro Flask 32oz Wide Mouth'],
    ['draft a product description for the kindle paperwhite', 'Kindle Paperwhite 16GB'],
    ['Write a description for the Sony WH-1000XM5 headphones', 'Sony WH-1000XM5 Headphones'],
    ['Describe the Dyson V15', 'Dyson V15 Detect Vacuum'],
    // A brand alone names no product — two Sony products share it.
    ['Write a description for my Sony product', null],
    // Nothing from the catalogue.
    ['Draft a product description', null],
    ['Write a description for a ceramic mug called Morning Ritual', null],
  ]
  for (const [text, expected] of table) assert.equal(matchProductName(text, CATALOGUE), expected, text)
})

test('the display name drops the variant suffix', () => {
  assert.equal(displayName('Nike Air Max 270 - Black/White'), 'Nike Air Max 270')
  assert.equal(displayName('Kindle Paperwhite 16GB'), 'Kindle Paperwhite 16GB')
})

test('the demo shop’s products are found by the names people say, the run-sheet’s prompt among them', () => {
  const names = SHOP.map((item) => item.name)
  assert.equal(matchProductName('Write a product description for the Boltline Commuter Max', names), 'Boltline Commuter Max Electric Scooter')
  assert.equal(matchProductName('Describe the Halocap Kids Helmet', names), 'Halocap Kids Helmet - Sky Blue')
  // The Urban Helmet comes in two colours: its name alone does not say which.
  assert.equal(matchProductName('Describe the Halocap Urban Helmet', names), null)
  assert.equal(matchProductName('Describe the Halocap Urban Helmet in sand', names), null)
  for (const name of names.filter((n) => !n.startsWith('Halocap Urban Helmet'))) {
    assert.equal(matchProductName(`Write a description for the ${displayName(name)}`, names), name, name)
  }
})

test('the product a description is asked for is read, so one the shop lacks can be named', () => {
  assert.equal(productAsked('Write a product description for the Zephyr Moon Scooter'), 'Zephyr Moon Scooter')
  assert.equal(productAsked('write a description for my Zephyr Moon Scooter please'), 'Zephyr Moon Scooter')
  for (const text of ['Draft a product description', 'Write a product description for my best seller', 'Write a product description for me', 'Write a description of a product']) {
    assert.equal(productAsked(text), null, text)
  }
})
