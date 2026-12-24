import assert from 'node:assert/strict'
import test from 'node:test'
import { CATALOGUE } from '../../src/business/catalogue.ts'
import { drawingFor, productArt } from '../../src/business/productArt.ts'
import { storeArt } from '../../src/business/storeArt.ts'
import { STORE_PRODUCTS } from '../../src/business/storeSales.ts'

test('every product has a picture, the same one every time, and it is one an <img> can show', () => {
  for (const product of CATALOGUE) {
    const url = productArt(product)
    assert.ok(url.startsWith('data:image/svg+xml,'), product.name)
    assert.equal(url, productArt(product))
    const svg = decodeURIComponent(url.slice(url.indexOf(',') + 1))
    assert.doesNotMatch(svg, /undefined|NaN/, product.name)
    assert.equal(svg.match(/<svg/g)?.length, 1)
    // One tag closed twice, or an attribute after "/>", would break the picture.
    assert.doesNotMatch(svg, /\/>\s*[a-z-]+=/, product.name)
  }
})

test('a product is drawn as what it is, not as what a word in its name suggests', () => {
  const drawn = (name: string) => drawingFor(CATALOGUE.find((p) => p.name.includes(name))!)
  assert.equal(drawn('Glide 350'), 'scooter')
  assert.equal(drawn('Ridge Hardtail'), 'bike')
  assert.equal(drawn('Light-Up Commuter Helmet'), 'helmet')
  assert.equal(drawn('Brake Pad Set'), 'tool')
  assert.equal(drawn('Knee and Elbow Pad Set'), 'pads')
  assert.equal(drawn('Rear Light with Brake Sensor'), 'light')
  assert.equal(drawn('Tyre Sealant'), 'bottle')
  assert.equal(drawn('Gift Card'), 'card')
})

test('a product named by its colour is that colour', () => {
  const sand = CATALOGUE.find((p) => p.name.endsWith('Sand'))!
  const black = CATALOGUE.find((p) => p.name.endsWith('Matte Black'))!
  assert.notEqual(productArt(sand), productArt(black))
})

test('every piece the stores sell has a picture of its own, and an unknown SKU has none', () => {
  const pictures = STORE_PRODUCTS.map((product) => storeArt(product))
  assert.equal(new Set(pictures).size, STORE_PRODUCTS.length)
  for (const url of pictures) assert.doesNotMatch(decodeURIComponent(url!), /undefined|NaN/)
  assert.equal(storeArt({ sku: 'SKU-10000', name: 'Scooter' }), undefined)
})
