// The Hallonvik Candy (demo) seed against the reference tables of its catalogue: the
// eighteen tubs and cases at their trade prices, article numbers, GTINs in the GS1
// restricted-circulation range with correct check digits, case packs, the same allergen
// facts in every row, description and chat, dietary facts that agree with the
// ingredients, the collections and filters, what search and "Goes well with" find, the
// drawn pack shots (a tub for pick and mix), the theme's colour contrast, a header that
// sells to no one but the trade, and every link. Its trade settings and applications are
// in tests/b2b/hallonvikTrade.test.ts; Apply and Restore with it, across tabs and stores,
// in themeSwap.test.ts; the checks every demo store passes in demoStores.test.ts.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HALLONVIK_BLUEPRINT } from '../../src/storefront/demoStores/hallonvik.ts'
import { historyFor, snapshotFor } from '../../src/storefront/demoStores/install.ts'
import type { StoreSnapshot } from '../../src/storefront/demoStores/types.ts'
import {
  HALLONVIK_CANDY_TYPES, HALLONVIK_CHANNEL_ID, HALLONVIK_COLLECTION_NAMES, HALLONVIK_EXPORT_EMAIL, HALLONVIK_TRADE_EMAIL,
  MAJOR_ALLERGENS, allergenSentence,
} from '../../src/storefront/hallonvikDemo.ts'
import type { Allergen } from '../../src/storefront/hallonvikDemo.ts'
import { campaignStatus } from '../../src/storefront/campaigns.ts'
import { checkoutProfile } from '../../src/storefront/checkoutProfile.ts'
import { applyFilters, emptyFilters, facetGroups, listProducts, listingSorts, withoutPrices } from '../../src/storefront/facets.ts'
import type { FacetKey } from '../../src/storefront/facets.ts'
import { gridSettings } from '../../src/storefront/listing.ts'
import { productRows } from '../../src/storefront/productPage.ts'
import { productHandle, toHandle } from '../../src/storefront/handles.ts'
import { packShotSvg } from '../../src/storefront/packShot.ts'
import { recommendFor, searchStore } from '../../src/storefront/search.ts'
import { onBrandColor } from '../../src/storefront/themeSections.ts'
import { contrastRatio } from '../../src/utils/brandContrast.ts'
import type { SalesChannel } from '../../src/stores/useSalesChannels.ts'

const TODAY = '2026-12-07'
const home = snapshotFor(HALLONVIK_BLUEPRINT.homeChannel, 'hallonvik', TODAY)
const history = historyFor(HALLONVIK_CHANNEL_ID, TODAY)!
/** The store installed in another one (slot 5), as Apply would. */
const qaChannel: SalesChannel = {
  ...HALLONVIK_BLUEPRINT.homeChannel, id: 'qa-store', name: 'QA store',
  webStore: { ...HALLONVIK_BLUEPRINT.homeChannel.webStore!, domain: 'qa-store.example', blueprint: { original: null, slot: 5 } },
}
const copy = snapshotFor(qaChannel, 'hallonvik', TODAY)

type SeededProduct = StoreSnapshot['products'][number]
const ids = (products: { id: number }[]) => products.map((p) => p.id)
const spec = (p: SeededProduct, label: string): string => {
  const value = p.detail!.specs!.find((s) => s.label === label)?.value
  assert.ok(value !== undefined, `${p.name} has a ${label} row`)
  return value
}
const tubs = home.products.filter((p) => p.collections.includes('Pick and mix'))
const bags = home.products.filter((p) => p.collections.includes('Bags'))
/** The name of the candy, whatever it is packed in. */
const candyOf = (p: SeededProduct) => p.name.split(',')[0]!

/** A page's body by its handle. */
function page(handle: string): string {
  const found = home.content.find((e) => e.handle === handle)
  assert.ok(found, handle)
  return found.body
}
const entries = home.chatbot.config.knowledgeSources!.flatMap((s) => s.entries ?? [])
function entry(title: string) {
  const found = entries.find((e) => e.title === title)
  assert.ok(found, title)
  return found
}

test('the catalogue is the eighteen reference tubs and cases, at their trade prices, in their place', () => {
  assert.deepEqual(home.products.map((p) => [p.id, p.name, p.price]), [
    [8001, 'Sour Raspberry Hearts, 2.5 kg tub', '31.50'], [8002, 'Strawberry Cream Foam Hearts, 2.5 kg tub', '29.75'],
    [8003, 'Salty Licorice Diamonds, 3 kg tub', '36.90'], [8004, 'Sweet Licorice Ropes, 2.5 kg tub', '28.40'],
    [8005, 'Fruit Gummy Mix, 3 kg tub', '33.60'], [8006, 'Vegan Fruit Stars, 2.5 kg tub', '32.25'],
    [8007, 'Sour Cola Bottles, 2.5 kg tub', '30.80'], [8008, 'Milk Chocolate Toffee Bites, 2 kg tub', '41.20'],
    [8009, 'Sugar-Free Fruit Drops, 2 kg tub', '38.60'],
    [8010, 'Sour Raspberry Hearts, case of 18 × 100 g', '30.60'], [8011, 'Salty Licorice Diamonds, case of 16 × 120 g', '31.20'],
    [8012, 'Fruit Gummy Mix, case of 20 × 100 g', '33.00'], [8013, 'Foam Bananas, case of 24 × 80 g', '36.00'],
    [8014, 'Sour Apple Rings, case of 20 × 90 g', '31.00'], [8015, 'Milk Chocolate Raspberry Drops, case of 18 × 100 g', '39.60'],
    [8016, 'Sugar-Free Licorice Coins, case of 24 × 80 g', '43.20'], [8017, 'Licorice Raspberry Twists, case of 18 × 100 g', '28.80'],
    [8018, 'Sour Mix, case of 16 × 120 g', '32.00'],
  ])
  for (const p of home.products) {
    assert.equal(p.vendor, 'Hallonvik', p.name)
    assert.equal(p.compareAtPrice, '', `${p.name}: trade prices, nothing on sale`)
    assert.equal(p.publishStatus, 'Published')
    assert.deepEqual(p.channelIds, [HALLONVIK_CHANNEL_ID])
  }
})

test('the pack is the product: one variant each, its article number its SKU, and one sold out and one nearly so', () => {
  const articles = home.products.map((p) => spec(p, 'Article number'))
  assert.equal(new Set(articles).size, 18)
  for (const p of home.products) {
    assert.equal(p.detail!.hasVariants, false, p.name)
    assert.deepEqual(p.detail!.options, [])
    assert.equal(p.detail!.variantsList.length, 1)
    assert.equal(p.sku, spec(p, 'Article number'))
    assert.equal(p.detail!.variantsList[0]!.sku, p.sku)
    assert.match(p.sku, /^HV-3[12]1\d\d$/)
  }
  assert.ok(tubs.every((p) => p.sku.startsWith('HV-311')) && bags.every((p) => p.sku.startsWith('HV-321')), 'tubs 311xx, cases of bags 321xx')
  assert.deepEqual(home.products.filter((p) => p.inventory === 0).map((p) => p.id), [8016])
  assert.deepEqual(home.products.filter((p) => p.inventory > 0 && p.inventory < 10).map((p) => p.id), [8013])
})

/** The GTIN-13 check digit of twelve digits, as GS1 computes it: weights 1 and 3 from the left. */
function gtinCheckDigit(first12: string): number {
  const sum = [...first12].reduce((total, digit, i) => total + Number(digit) * (i % 2 === 0 ? 1 : 3), 0)
  return (10 - (sum % 10)) % 10
}

test('every GTIN is a GTIN-13 in the GS1 restricted-circulation range (20-29), with a correct check digit, never shared', () => {
  assert.equal(gtinCheckDigit('400638133393'), 1, 'the check digit rule, on a textbook GTIN-13')
  const gtins = home.products.map((p) => spec(p, 'GTIN'))
  assert.equal(new Set(gtins).size, 18)
  for (const gtin of gtins) {
    assert.match(gtin, /^2[0-9]\d{11}$/, `${gtin}: 13 digits, prefix 20-29, so it can never be a real product's barcode`)
    assert.equal(Number(gtin[12]), gtinCheckDigit(gtin.slice(0, 12)), `${gtin}: check digit`)
  }
})

test('pick and mix is sold loose in tubs of 2 to 3 kg; bags in cases of 12 to 24 bags of 80 to 120 g, as every page says', () => {
  assert.equal(tubs.length, 9)
  assert.equal(bags.length, 9)
  const kgs = tubs.map((p) => {
    const [, kg] = /^1 tub of ([\d.]+) kg, sold loose by weight$/.exec(spec(p, 'Case pack')) ?? []
    assert.ok(kg, `${p.name}: ${spec(p, 'Case pack')}`)
    assert.ok(p.name.endsWith(`, ${kg} kg tub`), p.name)
    assert.ok(spec(p, 'Net weight').startsWith(`${kg} kg (`), p.name)
    assert.equal(spec(p, 'Cases per pallet'), '48 tubs')
    return Number(kg)
  })
  const packs = bags.map((p) => {
    const [, count, grams] = /^(\d+) bags of (\d+) g$/.exec(spec(p, 'Case pack')) ?? []
    assert.ok(count && grams, `${p.name}: ${spec(p, 'Case pack')}`)
    assert.ok(p.name.endsWith(`, case of ${count} × ${grams} g`), p.name)
    assert.ok(spec(p, 'Net weight').startsWith(`${(Number(count) * Number(grams)) / 1000} kg (`), p.name)
    assert.equal(spec(p, 'Cases per pallet'), '120 cases')
    return [Number(count), Number(grams)] as const
  })
  for (const kg of kgs) assert.ok(kg >= 2 && kg <= 3)
  for (const [count, grams] of packs) assert.ok(count >= 12 && count <= 24 && grams >= 80 && grams <= 120)
  // What the FAQ, the chatbot and the collection pages say about the packs is exactly the range sold.
  const range = `Pick and mix comes in tubs of ${Math.min(...kgs)} to ${Math.max(...kgs)} kg, sold loose by weight. Bags come in cases of ${Math.min(...packs.map((p) => p[0]))} to ${Math.max(...packs.map((p) => p[0]))} bags of ${Math.min(...packs.map((p) => p[1]))} to ${Math.max(...packs.map((p) => p[1]))} g.`
  assert.ok(page('faq').includes(range), range)
  assert.ok(entry('Case packs and pallets').text.startsWith(range))
  assert.ok(page('faq').includes('A pallet holds 48 tubs or 120 cases'))
  // An order has no field for a pallet (only a PO number), so the buyer asks the trade desk for one.
  assert.ok(page('faq').includes('Write to our <a href="/page/contact">trade desk</a> and we pack it as one pallet.'))
  assert.ok(!/on your order/i.test(page('faq')))
})

/** Major allergens an ingredient list names in capitals, as the label convention has it. */
function capitalAllergens(ingredients: string): Allergen[] {
  const words: Record<string, Allergen> = { MILK: 'milk', WHEAT: 'wheat', SOY: 'soy', EGG: 'eggs', EGGS: 'eggs', PEANUTS: 'peanuts', HAZELNUTS: 'hazelnuts', ALMONDS: 'almonds', SESAME: 'sesame', FISH: 'fish', SHELLFISH: 'shellfish' }
  return [...new Set((ingredients.match(/\b[A-Z]{3,}\b/g) ?? []).map((w) => words[w]).filter((a): a is Allergen => !!a))]
}
/** The allergens a row names ("Milk and soy" → milk, soy); none for "None of …" or "Nothing else". */
function rowAllergens(value: string): string[] {
  return /^(none|nothing)/i.test(value) ? [] : value.toLowerCase().split(/, | and /)
}

test('the same allergen facts everywhere: the ingredients, the Allergens and May contain rows, and the description', () => {
  for (const p of home.products) {
    const contains = rowAllergens(spec(p, 'Allergens'))
    const may = rowAllergens(spec(p, 'May contain'))
    for (const allergen of [...contains, ...may]) assert.ok((MAJOR_ALLERGENS as readonly string[]).includes(allergen), `${p.name}: ${allergen} is a major allergen`)
    // Every allergen the ingredients name in capitals is in the Allergens row, and nothing else.
    assert.deepEqual([...contains].sort(), capitalAllergens(spec(p, 'Ingredients')).sort(), p.name)
    assert.equal(contains.filter((a) => may.includes(a)).length, 0, `${p.name}: an allergen it contains is not also a maybe`)
    // The description ends its story with exactly those facts.
    assert.ok(p.detail!.description.includes(allergenSentence(contains as Allergen[], may as Allergen[])), p.name)
  }
  // What the FAQ and the chatbot say of whole kinds of candy holds for every one of them.
  for (const p of home.products.filter((x) => /licorice/i.test(x.name))) assert.ok(rowAllergens(spec(p, 'Allergens')).includes('wheat'), `${p.name}: our licorice contains wheat`)
  for (const p of home.products.filter((x) => x.collections.includes('Chocolate'))) assert.deepEqual(rowAllergens(spec(p, 'Allergens')), ['milk', 'soy'], `${p.name}: our chocolate contains milk and soy`)
  for (const text of [page('faq'), entry('Allergens and ingredients').text]) {
    assert.ok(text.includes('Our licorice contains wheat, and our chocolate contains milk and soy.'))
    assert.ok(text.includes('Always check the label on the case'))
  }
  // A chat that quoted a product's allergens quoted its rows.
  const toffee = home.products.find((p) => p.id === 8008)!
  const said = history.conversations.flatMap((c) => c.messages).find((m) => m.from === 'bot' && m.text.startsWith('Milk Chocolate Toffee Bites:'))!.text
  assert.ok(said.startsWith(`Milk Chocolate Toffee Bites: ${allergenSentence(['milk', 'soy'], ['hazelnuts'])}`), said)
  assert.equal(spec(toffee, 'May contain'), 'Hazelnuts')
})

test('dietary facts agree with the ingredients and the collections: vegan is without gelatin, milk, eggs or shellac', () => {
  for (const p of home.products) {
    const ingredients = spec(p, 'Ingredients').toLowerCase()
    const dietary = spec(p, 'Dietary')
    const vegan = /\bvegan\b/i.test(dietary)
    const gelatinFree = /gelatin-free/i.test(dietary)
    const palmFree = /palm-oil-free/i.test(dietary)
    assert.equal(p.collections.includes('Vegan'), vegan, p.name)
    assert.equal(p.collections.includes('Gelatin-free'), gelatinFree, p.name)
    assert.equal(p.collections.includes('Palm-oil-free'), palmFree, p.name)
    if (vegan) {
      assert.ok(gelatinFree, `${p.name}: vegan is gelatin-free`)
      assert.equal(ingredients.match(/gelatin|milk|egg|shellac|beeswax|carmine|honey|butter/)?.[0], undefined, p.name)
    }
    assert.equal(/gelatin/.test(ingredients), !gelatinFree, `${p.name}: gelatin in the ingredients exactly when it is not gelatin-free`)
    assert.equal(/\bpalm\b/.test(ingredients), !palmFree, `${p.name}: palm oil in the ingredients exactly when it is not palm-oil-free`)
    if (/gelatin/.test(ingredients)) assert.match(ingredients, /gelatin \((pork|beef)\)/, `${p.name}: says where its gelatin is from`)
  }
  // "Most of our candy is made without palm oil; the Milk Chocolate Toffee Bites are the exception."
  assert.deepEqual(home.products.filter((p) => !p.collections.includes('Palm-oil-free')).map(candyOf), ['Milk Chocolate Toffee Bites'])
  assert.ok(page('faq').includes('the Milk Chocolate Toffee Bites are the exception'))
})

test('every product has its full spec sheet, in one order, with nutrition per 100 g, shelf life and storage', () => {
  const labels = ['Article number', 'GTIN', 'Case pack', 'Net weight', 'Flavor', 'Dietary', 'Allergens', 'May contain', 'Ingredients', 'Nutrition per 100 g', 'Shelf life', 'Storage', 'Cases per pallet', 'Made in']
  for (const p of home.products) {
    assert.deepEqual(p.detail!.specs!.map((s) => s.label), labels, p.name)
    assert.match(spec(p, 'Nutrition per 100 g'), /^Energy \d+ kJ \/ \d+ kcal; fat [\d.]+ g, of which saturates [\d.]+ g; carbohydrate [\d.]+ g, of which sugars [\d.]+ g(, of which polyols [\d.]+ g)?; protein [\d.]+ g; salt [\d.]+ g$/, p.name)
    assert.equal(p.detail!.countryOfOrigin, 'Sweden')
    assert.equal(spec(p, 'Made in'), 'Sweden')
  }
  // Chocolate keeps 9 months, the sugar-free drops 18, everything else 12, as the FAQ says, and
  // leaves the warehouse with at least half of that left, as the FAQ and the chatbot say too.
  const months = (p: SeededProduct) => Number(/^(\d+) months/.exec(spec(p, 'Shelf life'))![1])
  const monthsLeft = (p: SeededProduct) => Number(/at least (\d+) months left/.exec(spec(p, 'Shelf life'))![1])
  for (const p of home.products) {
    const expected = p.collections.includes('Chocolate') ? 9 : candyOf(p) === 'Sugar-Free Fruit Drops' ? 18 : 12
    assert.equal(months(p), expected, p.name)
    assert.ok(monthsLeft(p) * 2 >= months(p), `${p.name}: ${spec(p, 'Shelf life')}`)
  }
  assert.ok(page('faq').includes('Every case and tub leaves our warehouse with at least half of that left'))
  assert.ok(page('faq').includes('Most of our candy keeps for 12 months from the day it is made, chocolate for 9 and sugar-free drops for 18.'))
  // A candy made without sugar says what its sweeteners can do.
  for (const p of home.products.filter((x) => x.collections.includes('Sugar-free'))) assert.ok(p.detail!.description.includes('Excess consumption may have a laxative effect.'), p.name)
  // A tub and a case of the same candy have the same label.
  for (const tub of tubs) {
    const bag = bags.find((b) => candyOf(b) === candyOf(tub))
    if (!bag) continue
    for (const label of ['Ingredients', 'Allergens', 'May contain', 'Dietary', 'Nutrition per 100 g', 'Shelf life']) assert.equal(spec(bag, label), spec(tub, label), `${candyOf(tub)} ${label}`)
  }
})

test('the collections are the two formats, the six candy types and three dietary needs; candy type is the Category filter', () => {
  assert.deepEqual(home.collections.map((c) => [c.id, c.title, c.productCount]), [
    [8901, 'Pick and mix', 9], [8902, 'Bags', 9], [8903, 'Gummies', 3], [8904, 'Licorice', 4], [8905, 'Foam', 2], [8906, 'Sour', 5],
    [8907, 'Chocolate', 2], [8908, 'Sugar-free', 2], [8909, 'Vegan', 10], [8910, 'Gelatin-free', 12], [8911, 'Palm-oil-free', 17],
  ])
  assert.deepEqual(home.collections.map((c) => c.title), [...HALLONVIK_COLLECTION_NAMES])
  for (const p of home.products) {
    assert.ok((HALLONVIK_CANDY_TYPES as readonly string[]).includes(p.detail!.tag), p.name)
    assert.equal(p.collections[0], p.detail!.tag, `${p.name}: its candy type first`)
    assert.ok(p.collections[1] === 'Pick and mix' || p.collections[1] === 'Bags', p.name)
  }
  // The Category filter lists by candy type, as the facets read it.
  const sour = applyFilters(home.products, { ...emptyFilters(), category: ['sour'] })
  assert.deepEqual(ids(sour), [8001, 8007, 8010, 8014, 8018])
  assert.deepEqual(ids(applyFilters(home.products, { ...emptyFilters(), category: ['sugar-free'] })), [8009, 8016])
  const grid = home.theme.templates.collection.find((s) => s.kind === 'collection-grid')!.settings
  assert.deepEqual([grid.filters, grid.facets, grid.sort, grid.quickAdd, grid.cardStyle], [true, 'category,flavor,dietary,price', true, true, 'Boxed'])
})

test('the collection page filters by candy type, flavor and dietary need, and by price only where prices show', () => {
  const settings = gridSettings(home.theme.templates.collection)
  assert.deepEqual(settings.facets, ['category', 'flavor', 'dietary', 'price'])
  const panel = (omit: FacetKey[] = []) => facetGroups(home.products, emptyFilters(), { facets: settings.facets, omit })
  // Prices shown (an approved buyer): every group, in the template's order.
  assert.deepEqual(panel().map((g) => g.label), ['Category', 'Flavor', 'Dietary', 'Price'])
  // Prices hidden (everyone else): the page leaves the price group out, and offers no sort by price.
  assert.deepEqual(panel(['price']).map((g) => g.label), ['Category', 'Flavor', 'Dietary'])
  assert.deepEqual(listingSorts('collection', { prices: false }).map((s) => s.value), ['featured', 'newest', 'name'])
  const values = (key: FacetKey) => panel().find((g) => g.key === key)!.values.map((v) => [v.label, v.count])
  assert.deepEqual(values('category'), [['Sour', 5], ['Foam', 2], ['Licorice', 4], ['Gummies', 3], ['Chocolate', 2], ['Sugar-free', 2]])
  assert.deepEqual(values('dietary'), [['Vegan', 10], ['Gelatin-free', 12], ['Palm-oil-free', 17]])
  // Every flavor the spec rows name, A to Z, each counting the tubs and cases of it.
  assert.deepEqual(values('flavor').map(([label]) => label), [...new Set(home.products.map((p) => spec(p, 'Flavor')))].sort((a, b) => a.localeCompare(b)))
  assert.deepEqual(values('flavor').find(([label]) => label === 'Raspberry'), ['Raspberry', 2])
  // The dietary filter lists what the dietary collections hold.
  for (const need of ['Vegan', 'Gelatin-free', 'Palm-oil-free']) {
    assert.deepEqual(ids(applyFilters(home.products, { ...emptyFilters(), dietary: [toHandle(need)] })), ids(home.products.filter((p) => p.collections.includes(need))), need)
  }
  // Sour and vegan: the raspberry hearts and the apple rings, a tub and two cases.
  assert.deepEqual(ids(applyFilters(home.products, { ...emptyFilters(), category: ['sour'], dietary: ['vegan'] })), [8001, 8010, 8014])
  // A price in the URL is not read while prices are hidden (withoutPrices), and a price sort falls back to the catalogue's order.
  const asked = withoutPrices({ ...emptyFilters('price-desc'), price: ['0-35'], flavor: ['raspberry'] })
  assert.deepEqual([asked.price, asked.sort, ids(listProducts(home.products, asked))], [[], 'featured', [8001, 8010]])
})

test('the product page puts the allergens in a row of their own under the description, and the rest of the spec sheet under Specifications', () => {
  const blocks = home.theme.templates.product.find((s) => s.kind === 'product-detail')!.blocks
  const toffee = home.products.find((p) => p.id === 8008)!
  const rows = productRows(blocks, toffee, { sizeGuide: false })
  assert.deepEqual(rows.map((r) => [r.title, r.open]), [
    ['Description', true], ['Allergens and ingredients', true], ['Specifications', true], ['Delivery and claims', false],
  ])
  assert.deepEqual(rows[1]!.specs.map((s) => s.label), ['Allergens', 'May contain', 'Ingredients', 'Dietary'])
  assert.deepEqual(rows[1]!.specs.slice(0, 2).map((s) => s.value), ['Milk and soy', 'Hazelnuts'])
  assert.deepEqual(rows[2]!.specs.map((s) => s.label), ['Article number', 'GTIN', 'Case pack', 'Net weight', 'Flavor', 'Nutrition per 100 g', 'Shelf life', 'Storage', 'Cases per pallet', 'Made in'])
  // Between them, every row of the spec sheet, each once.
  for (const p of home.products) {
    const [, allergens, rest] = productRows(blocks, p, { sizeGuide: false })
    assert.deepEqual([...allergens!.specs, ...rest!.specs].map((s) => s.label).sort(), p.detail!.specs!.map((s) => s.label).sort(), p.name)
  }
})

test('the search rules change what a search finds, as the catalogue tables say', () => {
  const rules = { synonyms: home.merchandising.synonyms, redirects: home.merchandising.redirects, pins: home.merchandising.searchPins, hiddenProductIds: [] }
  const none = { synonyms: [], redirects: [], pins: [], hiddenProductIds: [] }
  const found = (query: string, withRules = true) => ids(searchStore(query, home.products, withRules ? rules : none).products)
  assert.deepEqual(found('liquorice', false), [])
  assert.deepEqual(found('liquorice'), [8003, 8004, 8011, 8017, 8016])
  assert.deepEqual(found('marshmallow', false), [])
  assert.deepEqual(found('marshmallow'), [8002, 8013])
  assert.deepEqual(found('salmiak'), [8003, 8011, 8016])
  assert.deepEqual(found('bulk candy', false), [])
  assert.deepEqual(found('bulk candy'), [8005, 8001, 8002, 8003, 8004, 8006, 8007, 8008, 8009])
  assert.deepEqual(found('vegan').slice(0, 3), [8010, 8014, 8006], 'the pinned vegan candy leads')
  assert.deepEqual([...found('vegan')].sort(), [...found('vegan', false)].sort(), 'the pin reorders, it adds nothing')
  const store = 'https://2000290-18.uat.maropost.store'
  assert.equal(searchStore('export', home.products, rules).redirectTo, `${store}/page/export`)
  assert.equal(searchStore('shelf life', home.products, rules).redirectTo, `${store}/page/faq`)
  assert.equal(searchStore('trade account', home.products, rules).redirectTo, `${store}/trade/apply`)
  assert.equal(searchStore('business account', home.products, rules).redirectTo, `${store}/trade/apply`)
})

test('"Goes well with" puts a candy beside the others of its kind first', () => {
  const engine = home.merchandising.engines.find((e) => e.status === 'active')!
  assert.equal(engine.name, 'Goes well with')
  const row = (id: number) => ids(recommendFor(home.products.find((p) => p.id === id)!, home.products, { ...engine, type: engine.type as 'frequently_purchased_together' }).slice(0, 4))
  assert.deepEqual(row(8001), [8010, 8014, 8007, 8003])
  assert.deepEqual(row(8008)[0], 8015, 'the other chocolate first')
})

test('two campaigns, one over and one to come, so the announcement bar keeps the store\'s words', () => {
  const now = new Date(`${TODAY}T12:00:00`)
  assert.deepEqual(home.campaigns.map((c) => [c.name, c.targets, c.offer?.code, campaignStatus(c, now)]), [
    ['Halloween pick and mix', ['Pick and mix'], 'SPOOKY5', 'Ended'],
    ['Valentine’s hearts', ['Sour', 'Foam'], 'HEARTS5', 'Scheduled'],
  ])
  for (const c of home.campaigns) for (const target of c.targets) assert.ok(home.collections.some((col) => col.title === target), target)
})

test('the store is a USD trade store with delivery to the US and Canada only, and copy that says what the checkout does', () => {
  const channel = HALLONVIK_BLUEPRINT.homeChannel
  assert.equal(channel.id, 'hallonvik-demo')
  assert.equal(channel.name, 'Hallonvik Candy (demo)')
  assert.equal(channel.storeNumber, 18)
  assert.equal(channel.webStore?.domain, '2000290-18.uat.maropost.store')
  assert.deepEqual(channel.webStore?.blueprint, { original: 'hallonvik', slot: 8 })
  assert.equal(channel.webStore?.currency, 'USD')
  assert.equal(channel.webStore?.locale, undefined)
  assert.equal(channel.webStore?.merchandiseConnected, true)
  assert.equal(channel.webStore?.demo, true)
  assert.equal(HALLONVIK_BLUEPRINT.seedVersion, 1)
  assert.equal(HALLONVIK_BLUEPRINT.industry, 'food')
  assert.equal(HALLONVIK_BLUEPRINT.card.kind, 'Candy wholesale')
  assert.deepEqual(HALLONVIK_BLUEPRINT.capabilities, { subscriptions: false, variantPicker: false, sizeGuide: false, vehicleFitment: false })
  assert.equal(HALLONVIK_BLUEPRINT.admin.timezone, 'America/Chicago')
  assert.deepEqual([HALLONVIK_BLUEPRINT.admin.audienceListId, HALLONVIK_BLUEPRINT.admin.announcementContentId], [908, 9007])
  assert.deepEqual(home.checkout, { ...checkoutProfile('USD'), countries: ['United States', 'Canada'], keepsAddress: true, pickup: false, expressDelivery: false })
  assert.deepEqual(home.plans, [])
  assert.deepEqual(home.sizeCharts, [])
  // Where the pages and the chatbot say the store delivers is where the checkout delivers; every other country is the export team's.
  for (const country of home.checkout.countries) {
    for (const text of [page('faq'), page('trade-terms'), entry('Lead times and delivery').text, entry('Who we sell to').text]) assert.ok(text.includes(country), `${country}`)
  }
  assert.ok(page('export').includes(HALLONVIK_EXPORT_EMAIL) && entry('Buying from outside the US and Canada').text.includes(HALLONVIK_EXPORT_EMAIL))
  assert.match(HALLONVIK_EXPORT_EMAIL, /@hallonvik\.example\.com$/)
  assert.match(HALLONVIK_TRADE_EMAIL, /@hallonvik\.example\.com$/)
  // One way of saying when an order ships, everywhere it is said.
  const delivery = entry('Lead times and delivery').text
  for (const text of [page('faq'), page('trade-terms')]) assert.ok(text.includes(delivery))
  const row = home.theme.templates.product.find((s) => s.kind === 'product-detail')!.blocks!.find((b) => b.settings.source === 'delivery-returns')!
  assert.ok(String(row.settings.text).startsWith(delivery))
  const copyText = JSON.stringify([home.content, home.chatbot, home.chrome, home.theme.templates])
  assert.equal(copyText.match(/click (&|and) collect|in-store pickup|free returns/i)?.[0], undefined)
  assert.equal(home.chrome.copyright, '© 2026 Hallonvik Candy (demo store)')
  assert.equal(home.chrome.wordmark, 'Hallonvik')
})

test('the header, the banner and the announcement sell to the trade, never to the public', () => {
  const t = home.theme.templates
  const hero = t.home.find((s) => s.kind === 'image-banner')!
  const shopperFacing = [
    home.chrome.nav.map((l) => l.label).join(' '),
    String(t.home.find((s) => s.kind === 'announcement-bar')!.settings.text),
    String(hero.settings.headline), String(hero.settings.subheadline),
    ...hero.blocks!.map((b) => String(b.settings.label)),
  ].join(' | ')
  assert.equal(shopperFacing.match(/\b(shop now|shop|buy now|add to cart|free shipping|order online|sale)\b/i)?.[0], undefined, shopperFacing)
  assert.match(String(t.home.find((s) => s.kind === 'announcement-bar')!.settings.text), /retailers only/i)
  assert.deepEqual(hero.blocks!.map((b) => [b.settings.label, b.settings.link]), [['Apply for a business account', '/trade/apply'], ['Browse the catalogue', '/collections/all']])
  assert.deepEqual(home.chrome.headerTools, ['account'])
  // The footer's own columns name the trade terms; "Business accounts" is added by the storefront from the settings.
  assert.ok(home.chrome.footerColumns.some((c) => c.items.some((i) => i.href === '/policies/trade-terms')))
})

/** The storefront paths the store serves, its trade pages included. */
function servedPaths(snapshot: StoreSnapshot): Set<string> {
  const collections = new Set([...snapshot.collections.map((c) => c.title), ...snapshot.products.flatMap((p) => p.collections)])
  return new Set([
    '/', '/cart-page', '/account', '/search', '/checkout', '/collections/all', '/trade/apply', '/quick-order',
    ...[...collections].map((title) => `/collections/${toHandle(title)}`),
    ...snapshot.products.map((p) => `/products/${productHandle(p)}`),
    ...snapshot.content.filter((e) => e.kind === 'page').map((e) => `/page/${e.handle}`),
    ...snapshot.content.filter((e) => e.kind === 'policy').map((e) => `/policies/${e.handle}`),
  ])
}

test('every header, footer, menu, section, page and chatbot link leads to a page the store serves, at home and installed', () => {
  for (const [snapshot, domain] of [[home, '2000290-18.uat.maropost.store'], [copy, 'qa-store.example']] as const) {
    const served = servedPaths(snapshot)
    const links = [
      ...snapshot.chrome.nav, ...snapshot.chrome.mobileNav, ...snapshot.chrome.footerColumns.flatMap((c) => [c.heading, ...c.items]),
      ...snapshot.menus.flatMap((m) => m.items.map((i) => ({ label: i.title, href: i.target }))),
    ].map((l) => l.href)
    for (const section of Object.values(snapshot.theme.templates).flat()) {
      for (const value of [section.settings, ...(section.blocks ?? []).map((b) => b.settings)]) {
        for (const key of ['link', 'buttonLink']) if (typeof value[key] === 'string' && value[key]) links.push(String(value[key]))
      }
    }
    for (const body of snapshot.content.map((e) => e.body)) for (const m of body.matchAll(/href="([^"]+)"/g)) links.push(m[1]!)
    for (const e of snapshot.chatbot.config.knowledgeSources!.flatMap((s) => s.entries ?? [])) links.push(e.url!)
    for (const r of snapshot.merchandising.redirects) links.push(r.leadsTo.replace(`https://${domain}`, ''))
    assert.ok(links.length > 40)
    for (const href of links) assert.ok(served.has(href), `${href} is a page of the store`)
  }
})

/** Candy brands a shopper might know (demoStores.test.ts checks every store for the other real brands), and the name this store first had in mind. */
const CANDY_BRANDS = new RegExp(`\\b(${[
  'candy ?people', 's-?m[äa]rke', 'dragster', 'zinq', 'rigi', 'peace signs?', 'swedish fish', 'haribo', 'malaco', 'cloetta', 'ahlgrens?',
  'bubs', 'fazer', 'aroma', 'marabou', 'dumle', 'polly', 'plopp', 'kexchoklad', 'l[äa]kerol', 'gott (&|och) blandat', 'sockerbit', 'sockerlund',
  'trolli', 'katjes', 'vidal', 'fini', 'maoam', 'skittles', 'twizzlers', 'red vines', 'jelly belly', 'sour patch', 'starburst', 'hershey',
  'ferrara', 'brach', 'squashies', 'swizzels', 'nidar', 'brynild', 'mentos', 'mars',
].join('|')})\\b`, 'i')

/** Every string in a value, with where it is. */
function* stringsOf(value: unknown, path = ''): Generator<[string, string]> {
  if (typeof value === 'string') yield [path, value]
  else if (Array.isArray(value)) for (const [i, item] of value.entries()) yield* stringsOf(item, `${path}[${i}]`)
  else if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) yield* stringsOf(item, path ? `${path}.${key}` : key)
}

test('it names no candy brand or product a shopper might know: everything is Hallonvik\'s own', () => {
  for (const [part, value] of [['home', home], ['history', history], ['blueprint', { card: HALLONVIK_BLUEPRINT.card, admin: HALLONVIK_BLUEPRINT.admin, channel: HALLONVIK_BLUEPRINT.homeChannel }]] as const) {
    for (const [where, text] of stringsOf(value)) {
      const readable = text.startsWith('data:image/svg+xml,') ? decodeURIComponent(text) : text
      assert.equal(readable.match(CANDY_BRANDS)?.[0], undefined, `${part}: ${where}: "${readable.slice(0, 80)}"`)
    }
  }
})

test('the products are drawn pack shots: a tub for pick and mix, a bag for a case of bags, in the store\'s colours', () => {
  const svgOf = (url: string) => {
    assert.ok(url.startsWith('data:image/svg+xml,'))
    return decodeURIComponent(url.slice('data:image/svg+xml,'.length))
  }
  const tubBody = 'M106 150 L294 150'
  const bagBody = 'M118 112 L282 112'
  for (const p of home.products) {
    assert.equal(p.imageUrls!.length, 2, p.name)
    const [front, angle] = p.imageUrls!.map(svgOf) as [string, string]
    const tub = p.collections.includes('Pick and mix')
    assert.ok(front.includes(tub ? tubBody : bagBody), `${p.name}: a ${tub ? 'tub' : 'bag'}`)
    assert.ok(front.includes(candyOf(p).toUpperCase().split(' ')[0]!), `${p.name}: its name is on the pack`)
    assert.ok(front.includes('#7a1840') && angle.includes('rotate(-9'), p.name)
  }
  assert.equal(HALLONVIK_BLUEPRINT.packShot?.shape, 'bag', 'a product the merchant adds without a picture gets a bag')
})

test('the tub is its own pack shape: a lid over a body that tapers to its foot, the name on it', () => {
  const draw = (shape: 'tub' | 'box') => packShotSvg({ name: 'Sour Mix', caption: '2.5 KG TUB', shape, ink: '#7a1840', surface: '#fbe9ee', accent: '#7cc242' })
  const tub = draw('tub')
  assert.notEqual(tub, draw('box'))
  assert.match(tub, /<path d="M106 150 L294 150 L278 318/, 'wider at the rim than at the foot')
  assert.match(tub, /<rect x="94" y="124" width="212" height="32"/, 'a lid wider than the rim')
  assert.match(tub, /<text[^>]*>SOUR MIX<\/text>/)
  assert.match(tub, /<rect x="118" y="286" width="164" height="10" fill="#7cc242"\/>/, 'the stripe sits inside the body')
})

test('the theme is Hallonvik: sections drawing, raspberry and cream, Space Grotesk over Figtree, pill buttons, and its colours pass WCAG 2.1 AA', () => {
  const s = home.theme.styles
  assert.deepEqual(s, {
    brandColor: '#7a1840', accentColor: '#b0215a', background: '#fff8f3', textColor: '#2a1420',
    headingFont: 'Space Grotesk', bodyFont: 'Figtree', cornerRadius: 12, buttonStyle: 'pill',
    saleBadgeColor: '#b3261e', customBadgeColor: '#7a1840', soldOutBadgeColor: '#6e5662', drawing: 'sections',
    buttonColor: '#7a1840', surfaceColor: '#fbe9ee', mutedColor: '#6e5662', dividerColor: '#f0d6df', headingCase: 'As typed',
    cardColor: '#ffffff', cardRadius: 16,
  })
  assert.equal(home.theme.id, 'theme-hallonvik')
  assert.equal(HALLONVIK_BLUEPRINT.card.thumbnail, '/storefront/hallonvik/theme.jpg')
  const ratio = (a: string, b: string) => contrastRatio(a, b)!
  const pairs: [string, string, string][] = [
    ['text on the page', s.textColor, s.background], ['text on the pink', s.textColor, s.surfaceColor!], ['text on a card', s.textColor, s.cardColor!],
    ['muted text on the page', s.mutedColor!, s.background], ['muted text on the pink', s.mutedColor!, s.surfaceColor!], ['muted text on a card', s.mutedColor!, s.cardColor!],
    ['button text', onBrandColor(s.buttonColor!)!, s.buttonColor!], ['header text on raspberry', onBrandColor(s.brandColor)!, s.brandColor],
    ['sale badge', onBrandColor(s.saleBadgeColor)!, s.saleBadgeColor], ['sold-out badge', onBrandColor(s.soldOutBadgeColor)!, s.soldOutBadgeColor],
    ['accent words on the page', s.accentColor, s.background],
  ]
  for (const [name, fg, bg] of pairs) assert.ok(ratio(fg, bg) >= 4.5, `${name}: ${ratio(fg, bg).toFixed(2)}:1`)
  assert.equal(onBrandColor(s.buttonColor!), '#ffffff')
})

test('the templates: a banner that asks retailers to apply, the range, how trade works, and a product page whose spec sheet opens', () => {
  const t = home.theme.templates
  const kinds = (template: keyof typeof t) => t[template].map((s) => s.kind)
  assert.deepEqual(kinds('home'), ['announcement-bar', 'header', 'image-banner', 'collection-grid', 'featured-products', 'icon-row', 'featured-products', 'newsletter', 'footer'])
  assert.deepEqual(kinds('product'), ['header', 'product-detail', 'featured-products', 'footer'])
  assert.deepEqual(kinds('collection'), ['header', 'collection-grid', 'footer'])
  assert.deepEqual(kinds('cart'), ['header', 'cart-summary', 'footer'])
  const section = (id: string) => Object.values(t).flat().find((s) => s.id === `hallonvik-${id}`)!
  assert.equal(section('home-hero').settings.image, '/storefront/hallonvik/hero.svg')
  assert.deepEqual(section('home-collections').blocks!.map((b) => [b.settings.label, b.settings.link, b.settings.image]), [
    ['Pick and mix', '/collections/pick-and-mix', '/storefront/hallonvik/tile-pick-and-mix.svg'],
    ['Bags', '/collections/bags', '/storefront/hallonvik/tile-bags.svg'],
    ['Vegan', '/collections/vegan', '/storefront/hallonvik/tile-vegan.svg'],
  ])
  assert.deepEqual([section('home-pick-and-mix').settings.collection, section('home-bags').settings.collection], ['pick-and-mix', 'bags'])
  assert.deepEqual(section('home-trade').blocks!.map((b) => [b.settings.icon, b.settings.link]), [
    ['user-check', '/trade/apply'], ['package', '/page/faq'], ['file-text', '/page/faq'], ['globe', '/page/export'],
  ])
  assert.deepEqual(section('product-detail').blocks!.map((b) => [b.settings.title, b.settings.source, b.settings.open]), [
    ['Description', 'description', true], ['Allergens and ingredients', 'specs', true], ['Specifications', 'specs', true], ['Delivery and claims', 'delivery-returns', false],
  ])
})

test('the chatbot answers on the confectionery profile, its knowledge agrees with the pages it names, and the store has three earlier chats and no subscribers', () => {
  assert.equal(home.chatbot.assistantProfile, 'confectionery')
  const config = home.chatbot.config
  assert.equal(config.brandName, 'Hallonvik assistant')
  assert.equal(config.storeType, 'Food & Beverage')
  for (const source of config.knowledgeSources!) assert.equal(source.items, source.entries!.length, source.name)
  const pages = new Map(home.content.map((e) => [`/${e.kind === 'page' ? 'page' : 'policies'}/${e.handle}`, e.body]))
  for (const e of entries) assert.ok(pages.has(e.url!), `${e.title} → ${e.url}`)
  assert.deepEqual(history.subscriptions, [])
  assert.deepEqual(history.conversations.map((c) => c.topic), ['Allergens', 'Minimum order', 'Business accounts'])
  // The minimum a chat quoted is the store's.
  assert.ok(history.conversations[1]!.messages[1]!.text.startsWith('Trade orders start at $500.00'))
})

test('installed in another store, the same store with that store\'s ids, channel and links', () => {
  assert.deepEqual(ids(copy.products), home.products.map((p) => p.id - 8000 + 58000))
  assert.ok(copy.products.every((p) => p.channelIds?.length === 1 && p.channelIds[0] === 'qa-store' && p.detail!.salesChannels[0] === 'QA store'))
  assert.equal(copy.products[0]!.detail!.variantsList[0]!.id, 5800101)
  assert.equal(copy.products[0]!.sku, 'HV-31101')
  assert.deepEqual(copy.merchandising.searchPins.map((p) => p.pinnedProductIds), [['58010', '58014', '58006']])
  assert.equal(copy.merchandising.redirects[0]!.leadsTo, 'https://qa-store.example/page/export')
  assert.deepEqual(copy.collections.map((c) => c.id), [58901, 58902, 58903, 58904, 58905, 58906, 58907, 58908, 58909, 58910, 58911])
  const text = JSON.stringify(copy)
  assert.ok(!text.includes('hallonvik-demo') && !text.includes('2000290-18'), 'nothing of the home store is left')
  assert.deepEqual(copy.products.map((p) => [p.name, p.price, p.inventory, p.detail!.specs]), home.products.map((p) => [p.name, p.price, p.inventory, p.detail!.specs]))
  // Each product has its own rows: editing one leaves the tub of the same candy as it was.
  const fresh = snapshotFor(HALLONVIK_BLUEPRINT.homeChannel, 'hallonvik', TODAY)
  fresh.products[9]!.detail!.specs![0]!.value = 'edited'
  assert.equal(fresh.products[0]!.detail!.specs![0]!.value, 'HV-31101')
})
