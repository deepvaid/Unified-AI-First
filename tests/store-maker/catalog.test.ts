import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergeCatalog } from '../../src/storeMaker/aiAnswers.ts'
import {
  catalogCount, describeSet, findProduct, numbersIn, placePhotos, priceText, productName, readCatalog, setItem, splitGoods, startCatalog, suggestSet, understood, withArticle,
  type CatalogItem, type ReadContext,
} from '../../src/storeMaker/catalog.ts'
import { readable } from '../../src/storeMaker/colors.ts'
import { readIdea } from '../../src/storeMaker/idea.ts'
import { LOOKS, SHOP_KINDS } from '../../src/storeMaker/looks.ts'
import { ART_SHAPES, productArt, productArtSvg, shapeFor } from '../../src/storeMaker/productArt.ts'
import { IDEAS } from './ideas.ts'

let made = 0
const id = () => `n${made++}`
const pottery = () => startCatalog('handmade mugs, bowls and vases', 'ceramics', (n) => `g${n}`)
const one = (goods: string, kind: ReadContext['kind']) => startCatalog(goods, kind, () => 'g0')
const read = (text: string, items: CatalogItem[], asking: ReadContext['asking'] = 'other', kind: ReadContext['kind'] = 'ceramics') => readCatalog(text, items, { kind, asking, id })
/** "Mug 28 x40, Bowl 34": what came of a message. */
const brief = (items: readonly CatalogItem[]) => items.map((item) => [item.name, item.price, item.stock === null ? null : `x${item.stock}`, item.option && `${item.option.name}:${item.option.values.join('/')}`].filter((part) => part !== null).join(' ')).join(', ')

test('the goods of a first message become products, and never with a price', () => {
  assert.deepEqual(splitGoods('handmade mugs, bowls and vases'), ['Mug', 'Bowl', 'Vase'])
  assert.deepEqual(splitGoods('minimalist silver rings and necklaces'), ['Silver Ring', 'Silver Necklace'], 'the silver is meant for both')
  assert.deepEqual(splitGoods('natural dog treats'), ['Dog Treats'], 'sold by the packet')
  assert.deepEqual(splitGoods('bouquets of dried flowers'), ['Bouquet of Dried Flowers'])
  assert.equal(productName('funny print T-shirts'), 'Funny Print T-shirt')
  for (const idea of IDEAS) {
    const { product, kind } = readIdea(idea)
    for (const item of startCatalog(product, kind, id)) assert.ok(item.name && item.price === null && item.stock === null && item.guess, idea)
  }
})

test('prices, counts and choices are read however they are said', () => {
  const cases: [text: string, items: CatalogItem[], asking: ReadContext['asking'], kind: ReadContext['kind'], expected: string][] = [
    ['Mugs are $28, bowls $34 and vases $62', pottery(), 'prices', 'ceramics', 'Mug 28, Bowl 34, Vase 62'],
    ['28, 34 and 62', pottery(), 'prices', 'ceramics', 'Mug 28, Bowl 34, Vase 62'],
    ['mugs 28, bowls 34.50, vases 62', pottery(), 'prices', 'ceramics', 'Mug 28, Bowl 34.5, Vase 62'],
    ['$28 each', pottery(), 'prices', 'ceramics', 'Mug 28, Bowl 28, Vase 28'],
    ['$28 for the mugs and $34 for the bowls', pottery(), 'prices', 'ceramics', 'Mug 28, Bowl 34, Vase'],
    ['mugs, bowls and vases at $28 each', pottery(), 'prices', 'ceramics', 'Mug 28, Bowl 28, Vase 28'],
    ['The mug is $28 and comes in sand, sky and moss. The vase is $1,200.', pottery(), 'prices', 'ceramics', 'Mug 28 Glaze:Sand/Sky/Moss, Bowl, Vase 1200'],
    ['We have 40 mugs, 20 bowls and 12 vases', pottery(), 'stock', 'ceramics', 'Mug x40, Bowl x20, Vase x12'],
    ['maybe 30 mugs, two dozen bowls and a hundred vases', pottery(), 'stock', 'ceramics', 'Mug x30, Bowl x24, Vase x100'],
    ['the mug is twenty-eight dollars', pottery(), 'prices', 'ceramics', 'Mug 28, Bowl, Vase'],
    ['40, 20 and 12', pottery(), 'stock', 'ceramics', 'Mug x40, Bowl x20, Vase x12'],
    ['about 50 of each', pottery(), 'stock', 'ceramics', 'Mug x50, Bowl x50, Vase x50'],
    ['A mug costs 28 dollars, there are 40 of them', pottery(), 'prices', 'ceramics', 'Mug 28 x40, Bowl, Vase'],
    ['Here you go! $14 each for 10 tabs. We’ve got 80 Lime and 50 Cherry.', one('energy tablets', 'drinks'), 'products', 'drinks', 'Lime 14 x80, Cherry 14 x50'],
    ['Small $18, large $32', one('soy candles', 'candles'), 'products', 'candles', 'Small Soy Candle 18, Large Soy Candle 32'],
    ['Mild $10, medium $11 and extra hot $12', one('hot sauce', 'food'), 'products', 'food', 'Mild Hot Sauce 10, Medium Hot Sauce 11, Extra Hot Sauce 12'],
    ['Hot sauce in mild, medium and hot, $12 a bottle, 60 in stock', one('hot sauce', 'food'), 'products', 'food', 'Hot Sauce 12 x60 Heat:Mild/Medium/Hot'],
    ['T-shirts in S, M, L and XL for $29', one('vintage band t-shirts', 'clothing'), 'products', 'clothing', 'Vintage Band T-shirt 29 Size:S/M/L/XL'],
    ['Lavender & sage candle, $24\nCedar candle, $24\nMatches, $6', one('soy candles', 'candles'), 'products', 'candles', 'Lavender & Sage Candle 24, Cedar Candle 24, Matches 6'],
    ['add a teapot for $85', pottery(), 'other', 'ceramics', 'Mug, Bowl, Vase, Teapot 85'],
    ['drop the vases', pottery(), 'other', 'ceramics', 'Mug, Bowl'],
    ['the mug should be $30 instead', pottery(), 'other', 'ceramics', 'Mug 30, Bowl, Vase'],
    ['So we have these chicken strips that go for nine fifty, I mean $9.50, and then there is a salmon one at $11', one('dog treats', 'pets'), 'products', 'pets', 'Chicken Strips 9.5, Salmon 11'],
    ['bump the bowl up to 36', pottery(), 'other', 'ceramics', 'Mug, Bowl 36, Vase'],
    ['also a teapot, $85', pottery(), 'other', 'ceramics', 'Mug, Bowl, Vase, Teapot 85'],
    ['call the mug Morning Mug', pottery(), 'other', 'ceramics', 'Morning Mug, Bowl, Vase'],
  ]
  for (const [text, items, asking, kind, expected] of cases) assert.equal(brief(read(text, items, asking, kind).items), expected, text)
})

test('Da Vinci’s own start takes the merchant’s fuller name, and the rest of it stays', () => {
  const lamps = read('Table lamps are $120, pendants $95 and night lights $38', one('handmade lamps', 'home'), 'products', 'home')
  assert.equal(brief(lamps.items), 'Table Lamp 120, Pendant 95, Night Light 38')
  assert.equal(lamps.added.length, 3, 'all three are said to be in')
  assert.equal(brief(read('the large mugs are $28', pottery(), 'prices').items), 'Large Mug 28, Bowl, Vase')
  assert.equal(brief(read('mugs are $28', pottery(), 'prices').items), 'Mug 28, Bowl, Vase')
  for (const said of ['make mugs $30', 'bump the mug to $30', 'sell the mug at $30', 'set mugs at $30']) assert.equal(brief(read(said, pottery(), 'prices').items), 'Mug 30, Bowl, Vase', said)
  // Once it is theirs, the name is too.
  const theirs = read('mugs are $28', pottery(), 'prices').items
  assert.equal(brief(read('the lovely mug is $30 now', theirs).items).split(',')[0], 'Mug 30')
})

test('the merchant’s own sign says what the prices are in', () => {
  const currency = (text: string) => read(text, pottery(), 'prices').currency
  assert.equal(currency('mugs $28'), 'USD')
  assert.equal(currency('mugs €28'), 'EUR')
  assert.equal(currency('they are all 30 pounds'), 'GBP')
  assert.equal(currency('kopp 299 kr'), 'SEK')
  assert.equal(currency('mugs A$28'), 'AUD')
  assert.equal(currency('mugs 28'), null, 'no sign, nothing new')
  assert.equal(priceText(28, 'USD'), '$28')
  assert.equal(priceText(14.5, 'EUR'), '€14.50')
})

test('a message that is not about the products changes nothing', () => {
  for (const text of ['what is the weather like', 'make the colors bolder', 'I have no idea yet', 'hmm', 'how much should I charge?', 'thanks!']) {
    for (const asking of ['products', 'prices', 'stock', 'other'] as const) {
      const items = pottery()
      const reading = read(text, items, asking)
      assert.ok(!understood(reading), `"${text}" (${asking}) gave ${brief(reading.items)}`)
      assert.deepEqual(reading.items, items)
    }
  }
})

test('no number is taken that the merchant did not write', () => {
  for (const text of ['Mugs are $28, bowls $34 and vases $62', 'mugs and bowls', '40 mugs at $28 each', '$14 each for 10 tabs', 'add a teapot for $85']) {
    const said = numbersIn(text)
    for (const item of read(text, pottery(), 'products').items) for (const number of [item.price, item.stock]) assert.ok(number === null || said.includes(number), `${text}: ${number}`)
  }
})

test('a product is found by the words that mean it, and by none when they could mean two', () => {
  const items = read('Small $18, large $32', one('soy candles', 'candles'), 'products', 'candles').items
  assert.equal(findProduct(items, 'the small one')?.name ?? findProduct(items, 'small')?.name, 'Small Soy Candle')
  assert.equal(findProduct(items, 'candle'), undefined)
  assert.equal(findProduct(pottery(), 'MUGS')?.name, 'Mug')
})

test('photos go by their name, then by the message, then in order, and none twice', () => {
  const photo = (name: string) => ({ id: name, name })
  const names = (items: readonly CatalogItem[]) => items.map((item) => item.photoIds)
  const byName = placePhotos(pottery(), [photo('bowl_01.jpg'), photo('IMG_2.jpg')])
  assert.deepEqual(names(byName.items), [['IMG_2.jpg'], ['bowl_01.jpg'], []])
  assert.equal(byName.placed, 2)
  assert.deepEqual(names(placePhotos(pottery(), [photo('a.jpg'), photo('b.jpg')], 'both of these are the vase').items), [[], [], ['a.jpg', 'b.jpg']])
  assert.deepEqual(names(placePhotos(pottery(), [photo('a.jpg')], '', false).items), [[], [], []], 'a photo from before is only placed when its name says where')
  const again = placePhotos(byName.items, [photo('bowl_01.jpg')])
  assert.equal(again.placed, 0)
  const four = placePhotos(pottery(), ['1', '2', '3', '4'].map(photo))
  assert.equal(four.left, 1)
  assert.deepEqual(names(placePhotos(one('soy candles', 'candles'), ['1', '2', '3'].map(photo)).items), [['1', '2', '3']], 'one product: they are all of it')
})

test('a set is of the two that cost least, saves something, and says only what is in it', () => {
  const items = read('Mugs are $28, bowls $34 and vases $62', pottery(), 'prices').items
  const idea = suggestSet(items)!
  assert.deepEqual([idea.name, idea.apart, idea.price], ['Mug and Bowl Set', 62, 55])
  assert.equal(suggestSet(read('Mugs are $34, bowls $28 and vases $62', pottery(), 'prices').items)!.name, 'Mug and Bowl Set', 'named in the order of the catalog')
  const item = setItem(idea, 's')
  assert.equal(describeSet(item, items), 'A mug and a bowl, together.')
  assert.equal(catalogCount([...items, item]), '3 products and a set')
  assert.equal(suggestSet(items.slice(0, 1)), null)
  assert.equal(suggestSet(pottery()), null, 'nothing to offer without prices')
  const cents = suggestSet(read('mugs $4.50, bowls $6.25', pottery(), 'prices').items)!
  assert.ok(cents.price < cents.apart)
  assert.equal(suggestSet(read('Small $18, large $32', one('soy candles', 'candles'), 'products', 'candles').items)!.name, 'Small and Large Soy Candle Set')
  assert.deepEqual(read('drop the mug', [...items, item]).items.map((each) => each.name), ['Bowl', 'Vase'], 'a set goes with its parts')
})

test('words for one and for several', () => {
  assert.deepEqual(['mug', 'espresso cup', 'dog treats', 'hot sauce'].map(withArticle), ['a mug', 'an espresso cup', 'dog treats', 'hot sauce'])
})

test('the AI’s catalog: descriptions yes, numbers and products only from the merchant', () => {
  const items = read('Mugs are $28 and bowls $34', pottery(), 'prices').items
  const by = (raw: unknown, message = 'Mugs are $28 and bowls $34', follow = false) => mergeCatalog(items, raw, { message, own: `handmade mugs, bowls and vases. ${message}`, kind: 'ceramics', id, follow })
  assert.deepEqual(by(null), items)
  assert.deepEqual(by({ products: 'x' }), items)
  const answered = by({ products: [
    { id: 'g0', name: 'Mug', price: 99, stock: 5, description: 'A steady cup for the first coffee of the day.', art: 'mug' },
    { id: 'g1', name: 'Bowl', price: 0, stock: 0, description: 'A healthy start to the day.', art: 'bowl' },
    { id: 'g2', name: 'Vase', price: 45, stock: 0, description: 'Holds 12 stems.', art: 'vase' },
    { id: 'new', name: 'Teapot', price: 80, stock: 0, description: 'For tea.', art: 'vase' },
  ] })
  assert.equal(answered.length, 3, 'a product nobody named is not added')
  assert.deepEqual(answered.map((item) => item.price), [28, 34, null], 'a price nobody said is not taken')
  assert.deepEqual(answered.map((item) => item.description), ['A steady cup for the first coffee of the day.', '', ''], 'no word on health, and no 12 stems')
  const followed = by({ products: [{ id: 'g0', name: 'Mug', price: 31, stock: 0, description: '', art: 'mug' }, { id: 'new', name: 'Butter dish', price: 40, stock: 0, description: 'Keeps the butter soft.', art: 'plate' }, { id: 'g2', name: 'Vase', price: 0, stock: 0, description: '', art: 'vase', remove: true }] },
    'let us go to 31 on mugs, bring in a butter dish at 40 and forget vases', true)
  assert.equal(brief(followed), 'Mug 31, Bowl 34, Butter Dish 40')
})

test('the AI may give Da Vinci’s own start the name the merchant used', () => {
  const start = one('soy candles', 'candles')
  const message = 'ok so I think we have a lavender one at $24'
  const [item] = mergeCatalog(start, { products: [{ id: 'g0', name: 'lavender candle', price: 24, stock: 0, description: '', art: 'candle' }] }, { message, own: message, kind: 'candles', id, follow: true })
  assert.deepEqual([item!.name, item!.price, item!.guess], ['Lavender Candle', 24, false])
  const [kept] = mergeCatalog(start, { products: [{ id: 'g0', name: 'Rose Candle', price: 24, stock: 0, description: '', art: 'candle' }] }, { message: 'they are $24', own: '', kind: 'candles', id, follow: true })
  assert.equal(kept!.name, 'Soy Candle', 'a name nobody said is not taken')
})

test('a drawing the AI chose stays when another product comes in', () => {
  const by = (list: CatalogItem[], art: string, message: string) => mergeCatalog(list, { products: list.map((item) => ({ id: item.id, name: item.name, price: 0, stock: 0, description: 'Long matches for your candles.', art })) }, { message, own: message, kind: 'candles', id: () => 'n1' })
  const [first] = by(one('matches', 'candles'), 'tag', 'matches are $6')
  assert.equal(first!.art, 'tag')
  assert.equal(by([first!], 'box', 'put in a diffuser')[0]!.art, 'tag')
})

test('every product has a drawing: whole, in the brand’s colors, and the same each time', () => {
  for (const shape of ART_SHAPES) {
    LOOKS.forEach((look, index) => {
      const palette = readable(look.palette)
      const svg = productArtSvg({ shape, palette, index, parts: ['mug', 'bowl'] })
      assert.ok(!/undefined|NaN/.test(svg), `${shape} on ${look.id}`)
      assert.equal(svg.split('<g').length, svg.split('</g>').length)
      assert.equal(svg, productArtSvg({ shape, palette, index, parts: ['mug', 'bowl'] }))
    })
  }
  assert.ok(productArt({ shape: 'mug', palette: LOOKS[0]!.palette }).startsWith('data:image/svg+xml,'))
  for (const kind of SHOP_KINDS) assert.ok(ART_SHAPES.includes(shapeFor('Something new', kind)))
  assert.equal(shapeFor('Large Soy Candle', 'home'), 'candle')
  assert.deepEqual([shapeFor('Pendant', 'home'), shapeFor('Gold Pendant', 'jewellery')], ['lamp', 'necklace'])
  assert.deepEqual(['Linen Trousers', 'Linen Scarf', 'Trail Boot', 'Wool Beanie'].map((name) => shapeFor(name, 'clothing')), ['trousers', 'scarf', 'shoe', 'hat'])
})

test('numbers without a currency, said plainly: prices when asked for prices, counts when asked for counts', () => {
  const read = (message: string, asking: 'prices' | 'stock', goods = 'armchairs and nightstands') => {
    const { items } = readCatalog(message, startCatalog(goods, 'home', (n) => `p${n}`), { kind: 'home', asking, id: (n) => `n${n}` })
    return items.map(({ name, price, stock }) => `${name} ${asking === 'prices' ? price : stock}`)
  }
  const priced = ['Armchair 480', 'Nightstand 190']
  for (const message of ['the armchair is 480 and the nightstand 190', 'armchair 480, nightstand 190', 'armchairs 480 nightstands 190', 'the armchair costs 480 and the nightstand costs 190', 'armchairs are 480 dollars and nightstands are 190']) assert.deepEqual(read(message, 'prices'), priced, message)
  // Da Vinci's guess was wrong: the products are the ones the merchant names, not "Armchair Is 480".
  assert.deepEqual(read('the armchair is 480 and the nightstand 190', 'prices', 'furniture'), priced)
  for (const message of ['six armchairs, ten nightstands', '6 armchairs and 10 nightstands']) assert.deepEqual(read(message, 'stock'), ['Armchair 6', 'Nightstand 10'], message)
  assert.deepEqual(read('half a dozen of each', 'stock'), ['Armchair 6', 'Nightstand 6'])
})
